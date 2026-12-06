import crypto from 'node:crypto';
import {
  DownloadStatus,
  OrderStatus,
  PaymentStatus,
  type Order,
} from '@prisma/client';
import { SITE_CONFIG } from '@/data/site';
import { getPrisma } from '@/lib/db/prisma';
import {
  getProductIdsCoveredByPurchase,
  getProductPdfMappings,
} from '@/lib/products/pdf-mapping';
import { getRazorpayClient } from '@/lib/razorpay/server';
import { generateOpaqueToken, hashToken } from '@/lib/orders/tokens';
import { sendPaymentConfirmationEmail } from '@/lib/orders/payment-email';
import type { DownloadLinkItem } from '@/types/order';

export function generateOrderNumber(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `EH-${stamp}-${suffix}`;
}

/**
 * Atomically and idempotently confirms a paid order, updates its Payment record,
 * and ensures DigitalDownload entitlements exist for every purchased workbook.
 */
export async function fulfillPaidOrderIdempotently(params: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature?: string;
  paymentMethod?: string;
}): Promise<Order> {
  const prisma = getPrisma();

  const confirmedOrder = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { gatewayOrderId: params.gatewayOrderId },
      include: {
        order: {
          include: {
            orderItems: {
              include: {
                product: {
                  include: {
                    bundleComponents: {
                      include: { product: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!payment || !payment.order) {
      throw new Error('Order record not found.');
    }
    if (
      Number(payment.amount) !== Number(payment.order.totalAmount) ||
      payment.currency !== payment.order.currency
    ) {
      throw new Error('Stored payment amount or currency does not match the order.');
    }

    const order = payment.order;

    if (
      payment.paymentStatus === PaymentStatus.CAPTURED &&
      payment.gatewayPaymentId !== params.gatewayPaymentId
    ) {
      throw new Error('A different payment has already completed this order.');
    }

    if (payment.paymentStatus !== PaymentStatus.CAPTURED) {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          gatewayPaymentId: params.gatewayPaymentId,
          ...(params.gatewaySignature
            ? { gatewaySignature: params.gatewaySignature }
            : {}),
          ...(params.paymentMethod
            ? { paymentMethod: params.paymentMethod }
            : {}),
          paymentStatus: PaymentStatus.CAPTURED,
          paidAt: new Date(),
        },
      });
    }

    let confirmedOrder: Order = order;
    if (
      order.orderStatus !== OrderStatus.CONFIRMED ||
      order.paymentStatus !== PaymentStatus.CAPTURED
    ) {
      confirmedOrder = await tx.order.update({
        where: { id: order.id },
        data: {
          orderStatus: OrderStatus.CONFIRMED,
          paymentStatus: PaymentStatus.CAPTURED,
        },
      });
    }

    // Provision one DigitalDownload row per unique PDF workbook in the order.
    const uniqueFiles = new Map<
      string,
      { productId: string; storageKey: string }
    >();
    const existingEntitlements = await tx.digitalDownload.findMany({
      where: { orderId: order.id },
      select: { productId: true, downloadUrlKey: true },
    });
    for (const item of order.orderItems) {
      const coveredProductIds = new Set(
        getProductIdsCoveredByPurchase(item.product)
      );
      for (const file of getProductPdfMappings(item.product)) {
        if (
          existingEntitlements.some(
            (entitlement) =>
              entitlement.downloadUrlKey === file.filePath &&
              coveredProductIds.has(entitlement.productId)
          )
        ) {
          continue;
        }
        uniqueFiles.set(`${file.productId}:${file.filePath}`, {
          productId: file.productId,
          storageKey: file.filePath,
        });
      }
    }

    const expiresAt = new Date(
      Date.now() + SITE_CONFIG.signedUrlExpirySeconds * 1000
    );

    for (const file of uniqueFiles.values()) {
      await tx.digitalDownload.upsert({
        where: {
          orderId_productId_downloadUrlKey: {
            orderId: order.id,
            productId: file.productId,
            downloadUrlKey: file.storageKey,
          },
        },
        update: {},
        create: {
          userId: order.userId,
          orderId: order.id,
          productId: file.productId,
          downloadTokenHash: hashToken(generateOpaqueToken()),
          downloadUrlKey: file.storageKey,
          expiresAt,
          maxDownloads: 10,
          downloadStatus: DownloadStatus.ACTIVE,
        },
      });
    }

    return confirmedOrder;
  });
  await sendPaymentConfirmationEmail(params.gatewayOrderId);
  return confirmedOrder;
}

/**
 * Checks Razorpay directly when an order is still pending so delayed callbacks
 * or closed browser tabs still recover cleanly.
 */
export async function syncOrderWithRazorpayIfPending(
  gatewayOrderId: string
): Promise<Order | null> {
  const prisma = getPrisma();
  const payment = await prisma.payment.findUnique({
    where: { gatewayOrderId },
    include: { order: true },
  });

  if (!payment) {
    return null;
  }

  if (
    payment.order.orderStatus === OrderStatus.CONFIRMED &&
    payment.order.paymentStatus === PaymentStatus.CAPTURED
  ) {
    return payment.order;
  }

  try {
    const razorpay = getRazorpayClient();
    const payments = await razorpay.orders.fetchPayments(gatewayOrderId);
    const expectedPaise = Math.round(Number(payment.amount) * 100);
    const confirmedPayment = payments.items?.find(
      (p) =>
        (p.status === 'captured' || p.status === 'authorized') &&
        Number(p.amount) === expectedPaise &&
        p.currency === payment.currency
    );

    if (confirmedPayment) {
      const razorpayPayment = confirmedPayment.status === 'authorized'
        ? await razorpay.payments.capture(confirmedPayment.id, expectedPaise, payment.currency)
        : confirmedPayment;
      if (razorpayPayment.status !== 'captured') return payment.order;
      return await fulfillPaidOrderIdempotently({
        gatewayOrderId,
        gatewayPaymentId: razorpayPayment.id,
        paymentMethod: razorpayPayment.method,
      });
    }
  } catch (err) {
    console.error('Razorpay order sync check failed:', err);
  }

  return payment.order;
}

/**
 * Rotates expiring signed download tokens for a confirmed order and returns
 * secure server download URLs.
 */
export async function issueFreshDownloadLinks(
  orderId: string
): Promise<DownloadLinkItem[]> {
  const prisma = getPrisma();
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      orderItems: {
        include: {
          product: {
            include: {
              bundleComponents: { include: { product: true } },
            },
          },
        },
      },
      digitalDownloads: {
        select: {
          productId: true,
          downloadUrlKey: true,
        },
      },
    },
  });
  if (!order) throw new Error('Order not found while issuing download links.');

  const expectedFiles = new Map<
    string,
    { productId: string; filePath: string; label: string }
  >();
  for (const item of order.orderItems) {
    const coveredProductIds = new Set(getProductIdsCoveredByPurchase(item.product));
    const savedEntitlements = order.digitalDownloads.filter(
      (download) => coveredProductIds.has(download.productId)
    );
    const currentMappings = getProductPdfMappings(item.product);
    const files = savedEntitlements.length
      ? savedEntitlements.map((download) => {
          const current = currentMappings.find(
            (file) => file.filePath === download.downloadUrlKey
          );
          return {
            productId: download.productId,
            filePath: download.downloadUrlKey,
            label: current?.label ?? download.downloadUrlKey.split('/').pop() ?? item.product.productName,
          };
        })
      : currentMappings;
    for (const file of files) {
      expectedFiles.set(`${file.productId}:${file.filePath}`, {
        productId: file.productId,
        filePath: file.filePath,
        label: file.label,
      });
    }
  }

  const expiresAt = new Date(
    Date.now() + SITE_CONFIG.signedUrlExpirySeconds * 1000
  );
  const links: DownloadLinkItem[] = [];

  for (const expected of expectedFiles.values()) {
    const dl = await prisma.digitalDownload.upsert({
      where: {
        orderId_productId_downloadUrlKey: {
          orderId,
          productId: expected.productId,
          downloadUrlKey: expected.filePath,
        },
      },
      update: {},
      create: {
        userId: order.userId,
        orderId,
        productId: expected.productId,
        downloadTokenHash: hashToken(generateOpaqueToken()),
        downloadUrlKey: expected.filePath,
        expiresAt,
        maxDownloads: 10,
        downloadStatus: DownloadStatus.ACTIVE,
      },
    });

    if (dl.downloadCount >= dl.maxDownloads) {
      await prisma.digitalDownload.update({
        where: { id: dl.id },
        data: { downloadStatus: DownloadStatus.LIMIT_REACHED },
      });
      links.push({
        label: expected.label,
        url: '',
        expiresInSeconds: 0,
        unavailableReason: 'limit_reached',
      });
      continue;
    }

    if (dl.downloadStatus === DownloadStatus.REVOKED) {
      links.push({
        label: expected.label,
        url: '',
        expiresInSeconds: 0,
        unavailableReason: 'revoked',
      });
      continue;
    }

    if (dl.downloadUrlKey !== expected.filePath) {
      throw new Error('Download entitlement does not match product configuration.');
    }

    const rawToken = generateOpaqueToken();
    await prisma.digitalDownload.update({
      where: { id: dl.id },
      data: {
        downloadTokenHash: hashToken(rawToken),
        expiresAt,
        downloadStatus: DownloadStatus.ACTIVE,
      },
    });

    links.push({
      label: expected.label,
      url: `/api/downloads?token=${encodeURIComponent(rawToken)}`,
      expiresInSeconds: SITE_CONFIG.signedUrlExpirySeconds,
    });
  }

  return links;
}
