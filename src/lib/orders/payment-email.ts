import { DownloadStatus, PaymentStatus } from '@prisma/client';
import { SITE_CONFIG, getSiteUrl } from '@/data/site';
import { getPrisma } from '@/lib/db/prisma';
import { generateOpaqueToken, hashToken } from '@/lib/orders/tokens';
import {
  getProductIdsCoveredByPurchase,
  getProductPdfMappings,
} from '@/lib/products/pdf-mapping';
import { downloadWorkbookPdf } from '@/lib/storage/workbook-pdfs';

const escapeHtml = (value: string) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

export async function sendPaymentConfirmationEmail(gatewayOrderId: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    console.error('Payment confirmation email was not sent: configure RESEND_API_KEY and EMAIL_FROM.');
    return;
  }

  const prisma = getPrisma();
  const payment = await prisma.payment.findUnique({
    where: { gatewayOrderId },
    include: {
      order: {
        include: {
          orderItems: {
            select: {
              productName: true,
              quantity: true,
              productId: true,
              product: {
                select: {
                  id: true,
                  productName: true,
                  slug: true,
                  productType: true,
                  pdfFileKey: true,
                  bundleComponents: {
                    select: {
                      product: {
                        select: {
                          id: true,
                          productName: true,
                          slug: true,
                          pdfFileKey: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          digitalDownloads: { include: { product: { select: { productName: true } } } },
        },
      },
    },
  });
  if (!payment || payment.paymentStatus !== PaymentStatus.CAPTURED) return;

  const now = new Date();
  const leaseExpiredBefore = new Date(now.getTime() - 5 * 60 * 1000);
  const claim = await prisma.payment.updateMany({
    where: {
      id: payment.id,
      paymentStatus: PaymentStatus.CAPTURED,
      receiptEmailSentAt: null,
      OR: [
        { receiptEmailClaimedAt: null },
        { receiptEmailClaimedAt: { lt: leaseExpiredBefore } },
      ],
    },
    data: { receiptEmailClaimedAt: now },
  });
  if (claim.count === 0) return;

  const expiresAt = new Date(now.getTime() + SITE_CONFIG.signedUrlExpirySeconds * 1000);
  const allowedDownloads = payment.order.digitalDownloads.filter((download) =>
    download.downloadStatus !== DownloadStatus.REVOKED &&
    download.downloadStatus !== DownloadStatus.LIMIT_REACHED &&
    payment.order.orderItems.some((item) =>
      getProductIdsCoveredByPurchase(item.product).includes(download.productId)
    )
  );
  const grants = allowedDownloads.map((download) => {
    const mapping = payment.order.orderItems
      .flatMap((item) => getProductPdfMappings(item.product))
      .find(
        (file) =>
          file.filePath === download.downloadUrlKey
      );
    const token = generateOpaqueToken();
    return {
      download,
      label: mapping?.label ?? download.downloadUrlKey.split('/').pop() ?? download.product.productName,
      token,
      tokenHash: hashToken(token),
    };
  });

  try {
    if (grants.length === 0) {
      throw new Error('No paid PDF download entitlements were created for this order.');
    }

    await prisma.downloadLinkToken.createMany({
      data: grants.map(({ download, tokenHash }) => ({
        digitalDownloadId: download.id,
        tokenHash,
        expiresAt,
      })),
    });

    const productLines = payment.order.orderItems
      .map((item) => `<li>${escapeHtml(item.productName)}${item.quantity > 1 ? ` &times; ${item.quantity}` : ''}</li>`)
      .join('');
    const downloadLinks = grants.map(({ label, token }) =>
      `<li><a href="${getSiteUrl()}/api/downloads?token=${encodeURIComponent(token)}">Download ${escapeHtml(label)}</a></li>`
    ).join('');
    const customerName = escapeHtml(payment.order.customerName || 'Learner');

    const uniqueDownloads = new Map(
      grants.map(({ download }) => [download.downloadUrlKey, download])
    );
    const attachments = [];
    for (const download of uniqueDownloads.values()) {
      const fileBytes = await downloadWorkbookPdf(download.downloadUrlKey);
      const fileName =
        download.downloadUrlKey.split('/').pop() ?? 'englishhub-workbook.pdf';
      attachments.push({
        filename: fileName,
        content: fileBytes.toString('base64'),
        contentType: 'application/pdf',
      });
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [payment.order.customerEmail],
        subject: `Your ${SITE_CONFIG.brandName} PDF purchase is confirmed`,
        html: `<p>Hi ${customerName},</p><p>Your payment for order ${escapeHtml(payment.order.orderNumber)} has been confirmed.</p><ul>${productLines}</ul><p>Total paid: ₹${Number(payment.order.totalAmount).toLocaleString('en-IN')}</p><p>Your secure PDF download link${grants.length > 1 ? 's' : ''} (valid for 10 minutes):</p><ul>${downloadLinks}</ul><p>If a link expires, visit <a href="${getSiteUrl()}/order-recovery">Order Recovery</a> to request fresh links.</p><p>Thank you,<br />${SITE_CONFIG.brandName}</p>`,
        attachments,
      }),
      cache: 'no-store',
    });
    if (!response.ok) {
      console.error('Payment confirmation email delivery failed:', response.status);
      await prisma.downloadLinkToken.deleteMany({ where: { tokenHash: { in: grants.map(({ tokenHash }) => tokenHash) } } });
      await prisma.payment.updateMany({ where: { id: payment.id, receiptEmailSentAt: null }, data: { receiptEmailClaimedAt: null } });
      return;
    }

    await prisma.payment.update({
      where: { id: payment.id },
      data: { receiptEmailSentAt: new Date(), receiptEmailClaimedAt: null },
    });
  } catch (error) {
    console.error('Payment confirmation email processing failed:', error);
    await prisma.downloadLinkToken.deleteMany({ where: { tokenHash: { in: grants.map(({ tokenHash }) => tokenHash) } } });
    await prisma.payment.updateMany({ where: { id: payment.id, receiptEmailSentAt: null }, data: { receiptEmailClaimedAt: null } });
  }
}
