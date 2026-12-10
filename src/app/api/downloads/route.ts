import { NextResponse } from 'next/server';
import { DownloadStatus, OrderStatus, PaymentStatus } from '@prisma/client';
import { getPrisma } from '@/lib/db/prisma';
import { hashToken } from '@/lib/orders/tokens';
import { getProductIdsCoveredByPurchase } from '@/lib/products/pdf-mapping';
import { isValidPrivatePdfKey } from '@/lib/products/learning-level';
import {
  downloadWorkbookPdf,
  WorkbookPdfNotFoundError,
  WorkbookStorageAccessError,
  WorkbookStorageConfigurationError,
} from '@/lib/storage/workbook-pdfs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  try {
    const token = searchParams.get('token')?.trim() ?? '';

    if (!token) {
      return NextResponse.json(
        { error: 'Missing download token.' },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    let emailGrant = false;
    let record = await prisma.digitalDownload.findUnique({
      where: { downloadTokenHash: hashToken(token) },
      include: {
        order: {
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
          },
        },
      },
    });
    if (!record) {
      const grant = await prisma.downloadLinkToken.findUnique({
        where: { tokenHash: hashToken(token) },
        include: {
          digitalDownload: {
            include: {
              order: {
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
                },
              },
            },
          },
        },
      });
      if (grant && grant.expiresAt.getTime() >= Date.now()) {
        record = grant.digitalDownload;
        emailGrant = true;
      } else if (grant) {
        return NextResponse.json({ error: 'Download link expired. Request a fresh link from Order Recovery.' }, { status: 410 });
      }
    }

    if (!record) {
      return NextResponse.json(
        { error: 'Invalid or expired download link.' },
        { status: 404 }
      );
    }

    if (
      record.order.orderStatus !== OrderStatus.CONFIRMED ||
      record.order.paymentStatus !== PaymentStatus.CAPTURED
    ) {
      return NextResponse.json(
        { error: 'Order payment is not confirmed.' },
        { status: 403 }
      );
    }

    const productWasPurchased = record.order.orderItems.some((item) =>
      getProductIdsCoveredByPurchase(item.product).includes(record.productId)
    );
    if (!productWasPurchased || !isValidPrivatePdfKey(record.downloadUrlKey)) {
      return NextResponse.json(
        { error: 'This workbook is not included in the verified order.' },
        { status: 403 }
      );
    }

    if (record.downloadStatus !== DownloadStatus.ACTIVE) {
      return NextResponse.json(
        { error: 'This download permission is no longer active.' },
        { status: 403 }
      );
    }

    if (!emailGrant && record.expiresAt.getTime() < Date.now()) {
      await prisma.digitalDownload.update({
        where: { id: record.id },
        data: { downloadStatus: DownloadStatus.EXPIRED },
      });
      return NextResponse.json(
        { error: 'Download link expired. Refresh your order page for a new link.' },
        { status: 410 }
      );
    }

    if (record.downloadCount >= record.maxDownloads) {
      await prisma.digitalDownload.update({
        where: { id: record.id },
        data: { downloadStatus: DownloadStatus.LIMIT_REACHED },
      });
      return NextResponse.json(
        { error: 'Download limit reached for this workbook.' },
        { status: 403 }
      );
    }

    let fileBytes: Buffer;
    try {
      fileBytes = await downloadWorkbookPdf(record.downloadUrlKey);
    } catch (error) {
      if (!(error instanceof WorkbookPdfNotFoundError)) throw error;
      return NextResponse.json(
        {
          error: 'The purchased workbook PDF is not available on the server.',
        },
        { status: 404 }
      );
    }

    const incremented = await prisma.digitalDownload.updateMany({
      where: {
        id: record.id,
        downloadStatus: DownloadStatus.ACTIVE,
        ...(emailGrant ? {} : { expiresAt: { gte: new Date() } }),
        downloadCount: { lt: record.maxDownloads },
      },
      data: { downloadCount: { increment: 1 } },
    });
    if (!incremented.count) {
      return NextResponse.json({ error: 'Download limit reached or download permission expired.' }, { status: 403 });
    }

    return new NextResponse(new Uint8Array(fileBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${(record.downloadUrlKey.split('/').pop() ?? 'workbook.pdf').replace(/["\\]/g, '_')}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    if (error instanceof WorkbookStorageAccessError) {
      console.error(
        'Secure PDF delivery storage permission denied:',
        error.permission
      );
      return NextResponse.json(
        { error: 'The purchased workbook is temporarily unavailable. Please contact support.' },
        { status: 503 }
      );
    }
    if (error instanceof WorkbookStorageConfigurationError) {
      console.error(
        'Secure PDF delivery requires workbook storage configuration:',
        error.configurationIssues
      );
      return NextResponse.json(
        { error: 'Private workbook storage is not configured. Please contact support.' },
        { status: 503 }
      );
    }
    console.error('Secure PDF download error:', error);
    return NextResponse.json(
      { error: 'Unable to deliver PDF right now.' },
      { status: 500 }
    );
  }
}
