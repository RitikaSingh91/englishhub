'use client';

import { DownloadIcon } from '@/components/common/Icons';
import { trackAnalyticsEvent } from '@/lib/analytics/ga4';

interface PDFDownloadButtonProps {
  label: string;
  url: string;
  orderId: string;
}

export function PDFDownloadButton({
  label,
  url,
  orderId,
}: PDFDownloadButtonProps) {
  function handleDownloadClick() {
    trackAnalyticsEvent('pdf_download', {
      file_label: label,
      order_id_present: Boolean(orderId),
    });
  }

  return (
    <a
      href={url}
      className="btn btn-primary"
      download
      onClick={handleDownloadClick}
      style={{ width: '100%' }}
    >
      <DownloadIcon size={18} />
      <span>Download: {label}</span>
    </a>
  );
}
