'use client';

import { useState } from 'react';
import { DownloadIcon } from '@/components/common/Icons';
import { trackAnalyticsEvent } from '@/lib/analytics/ga4';
import styles from './OrderConfirmation.module.css';

interface PDFDownloadButtonProps {
  label: string;
  url: string;
  orderId: string;
}

async function getDownloadError(response: Response): Promise<string> {
  const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
  if (contentType.includes('application/json')) {
    const body: unknown = await response.json().catch(() => null);
    if (
      body &&
      typeof body === 'object' &&
      'error' in body &&
      typeof body.error === 'string'
    ) {
      return body.error;
    }
  }
  return 'The download link is unavailable. Refresh your download links and try again.';
}

function getPdfFilename(contentDisposition: string | null, label: string): string {
  const encodedName = contentDisposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const plainName = contentDisposition?.match(/filename="?([^";]+)"?/i)?.[1];
  let filename = encodedName ?? plainName ?? `${label}.pdf`;
  try {
    filename = decodeURIComponent(filename);
  } catch {
    // Keep the original filename if it is not valid URI encoding.
  }
  const safeFilename = filename.replace(/[\\/:*?"<>|]/g, '_').trim();
  return /\.pdf$/i.test(safeFilename) ? safeFilename : `${safeFilename || 'workbook'}.pdf`;
}

export function PDFDownloadButton({
  label,
  url,
  orderId,
}: PDFDownloadButtonProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleDownloadClick() {
    if (isDownloading) return;
    setIsDownloading(true);
    setErrorMessage('');

    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(await getDownloadError(response));
      }

      const contentType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
      if (contentType !== 'application/pdf') {
        throw new Error('The server did not return a PDF. No file was downloaded.');
      }

      const fileBytes = await response.arrayBuffer();
      const signature = new Uint8Array(fileBytes, 0, Math.min(fileBytes.byteLength, 5));
      if (
        signature.length !== 5 ||
        signature[0] !== 0x25 ||
        signature[1] !== 0x50 ||
        signature[2] !== 0x44 ||
        signature[3] !== 0x46 ||
        signature[4] !== 0x2d
      ) {
        throw new Error('The downloaded file is not a valid PDF. No file was saved.');
      }

      const objectUrl = URL.createObjectURL(
        new Blob([fileBytes], { type: 'application/pdf' })
      );
      const downloadLink = document.createElement('a');
      downloadLink.href = objectUrl;
      downloadLink.download = getPdfFilename(
        response.headers.get('content-disposition'),
        label
      );
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

      trackAnalyticsEvent('pdf_download', {
        file_label: label,
        order_id_present: Boolean(orderId),
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to download the PDF. Please refresh your download links and try again.'
      );
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-primary"
        disabled={isDownloading}
        aria-busy={isDownloading}
        onClick={handleDownloadClick}
        style={{ width: '100%' }}
      >
        <DownloadIcon size={18} />
        <span>{isDownloading ? 'Preparing PDF…' : `Download ${label}`}</span>
      </button>
      {errorMessage ? (
        <p className={styles.errorText} role="alert">
          {errorMessage}
        </p>
      ) : null}
    </>
  );
}
