import { NextResponse } from 'next/server';
import { DownloadStatus, OrderStatus, PaymentStatus } from '@prisma/client';
import { getPrisma } from '@/lib/db/prisma';
import { hashToken } from '@/lib/orders/tokens';
import { downloadPrivatePdf, PrivatePdfNotFoundError } from '@/lib/storage/private-pdfs';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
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
      include: { order: true },
    });
    if (!record) {
      const grant = await prisma.downloadLinkToken.findUnique({
        where: { tokenHash: hashToken(token) },
        include: { digitalDownload: { include: { order: true } } },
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
      fileBytes = await downloadPrivatePdf(record.downloadUrlKey);
    } catch (error) {
      if (!(error instanceof PrivatePdfNotFoundError)) throw error;
      return NextResponse.json(
        {
          error:
            'Paid workbook file has not been uploaded to private storage yet.',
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
    console.error('Secure PDF download error:', error);
    return NextResponse.json(
      { error: 'Unable to deliver PDF right now.' },
      { status: 500 }
    );
  }
}
