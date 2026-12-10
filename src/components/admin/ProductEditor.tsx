'use client';

import { FormEvent, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  MAX_PDF_UPLOAD_BYTES,
  normalizeLearningLevel,
  PUBLISHABLE_LEARNING_LEVELS,
} from '@/lib/products/learning-level';

type Product = {
  id: string;
  productName: string;
  slug: string;
  description: string;
  price: string;
  originalPrice: string;
  category: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  pdfFileKey: string;
  productImage: string | null;
  productType: string;
  skillLevel: string;
};

const categories = ['Grammar', 'Vocabulary', 'Speaking', 'Writing', 'Reading', 'Other'];

function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function getEditorLevel(level?: string) {
  const normalized = level ? normalizeLearningLevel(level) : undefined;
  return normalized === 'INTERMEDIATE' || normalized === 'ADVANCED'
    ? normalized
    : 'BASIC';
}

export function ProductEditor({ product, canPublish, onCancel, onSaved }: { product: Product | null; canPublish: boolean; onCancel?: () => void; onSaved?: (message: string, error?: string) => void }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [level, setLevel] = useState(() => getEditorLevel(product?.skillLevel));
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function uploadPdf(file: File, skillLevel: string): Promise<string> {
    if (!file) return Promise.reject(new Error('Choose a PDF file.'));
    if (!file.name.toLowerCase().endsWith('.pdf') || file.type !== 'application/pdf') {
      return Promise.reject(new Error('Choose a valid PDF file.'));
    }
    if (file.size > MAX_PDF_UPLOAD_BYTES) {
      return Promise.reject(new Error(`PDF must be ${MAX_PDF_UPLOAD_BYTES / (1024 * 1024)} MB or smaller.`));
    }

    setUploadProgress(0);
    setUploading(true);

    const body = new FormData();
    body.append('file', file);
    body.append('skillLevel', skillLevel);
    const request = new XMLHttpRequest();
    request.open('POST', '/api/admin/uploads');
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100));
    };
    return new Promise((resolve, reject) => {
      request.onload = () => {
        let result: { fileKey?: string; error?: string };
        try {
          result = JSON.parse(request.responseText);
        } catch {
          reject(new Error('The upload returned an invalid response. Please try again.'));
          return;
        }
        if (request.status < 200 || request.status >= 300 || !result.fileKey) {
          reject(new Error(result.error ?? 'Upload failed.'));
          return;
        }
        setUploadProgress(100);
        resolve(result.fileKey);
      };
      request.onerror = () => reject(new Error('Unable to upload PDF. Check your connection and try again.'));
      request.onabort = () => reject(new Error('PDF upload was cancelled.'));
      request.send(body);
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const publish = submitter?.value === 'published';
    const form = new FormData(event.currentTarget);
    const productName = String(form.get('productName') ?? '').trim();
    const price = Number(form.get('price'));
    const originalPrice = Number(form.get('originalPrice'));
    const skillLevel = String(form.get('skillLevel') ?? level);
    if (originalPrice < price) {
      setError('Original price must be equal to or higher than the selling price.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(originalPrice) || originalPrice < price) {
      setError('Enter valid original and selling prices.');
      return;
    }
    if (!selectedFile && !product?.pdfFileKey) {
      setError('Upload a PDF file before saving this product.');
      return;
    }
    if (
      product &&
      product.productType !== 'BUNDLE_PDF' &&
      !selectedFile &&
      normalizeLearningLevel(product.skillLevel) !== skillLevel
    ) {
      setError('Upload the PDF again when changing its learning level so it is stored in the matching folder.');
      return;
    }
    if (product?.productType === 'BUNDLE_PDF' && selectedFile) {
      setError('Replace bundle PDFs by editing the included workbook products.');
      return;
    }

    setSaving(true);
    setError('');
    let uploadedKey = '';
    let productSaved = false;
    let fileName = selectedFile?.name ?? product?.pdfFileKey.split('/').pop() ?? 'PDF';
    try {
      if (selectedFile) {
        uploadedKey = await uploadPdf(selectedFile, skillLevel);
      }
      const payload = {
        productName,
        slug: product?.slug ?? productName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        description: form.get('description'),
        category: form.get('category'),
        skillLevel,
        price,
        originalPrice,
        ...(uploadedKey ? { pdfFileKey: uploadedKey } : {}),
        productImage: product?.productImage ?? null,
        productType: product?.productType ?? 'WORKBOOK_PDF',
        ...(!product ? { status: 'DRAFT' } : {}),
      };
      const response = await fetch(product ? `/api/admin/products/${product.id}` : '/api/admin/products', {
        method: product ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as {
        error?: string;
        product?: { id: string; status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'; pdfFileKey: string };
      };
      if (!response.ok) throw new Error(result.error ?? 'Could not save product.');
      productSaved = true;
      fileName = selectedFile?.name ?? result.product?.pdfFileKey.split('/').pop() ?? 'PDF';
      if (!product && publish && result.product) {
        const publishResponse = await fetch(`/api/admin/products/${result.product.id}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'publish' }),
        });
        const publishResult = await publishResponse.json() as {
          error?: string;
          product?: { status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' };
        };
        if (!publishResponse.ok) {
          const publishError = publishResult.error ?? 'Could not publish PDF.';
          if (onSaved) {
            onSaved(`${fileName} saved as a draft.`, `Publishing failed: ${publishError}`);
          } else {
            setError(`The PDF was saved as a draft, but publishing failed: ${publishError}`);
          }
          return;
        }
        result.product.status = publishResult.product?.status ?? 'PUBLISHED';
      }
      const successMessage = product
        ? `${fileName} updated successfully.`
        : `${fileName} ${result.product?.status === 'PUBLISHED' ? 'published successfully.' : 'saved as a draft.'}`;
      if (onSaved) {
        onSaved(successMessage);
      } else {
        router.push(`/admin/products?success=${result.product?.status === 'PUBLISHED' ? 'published' : 'draft'}`);
      }
    } catch (cause) {
      let message = cause instanceof Error ? cause.message : 'Could not save product.';
      if (!productSaved && uploadedKey) {
        try {
          const cleanup = await fetch('/api/admin/uploads', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fileKey: uploadedKey }),
          });
          if (!cleanup.ok) {
            const result = await cleanup.json() as { error?: string };
            message += ` The uploaded PDF remains in private workbook storage because cleanup was blocked: ${result.error ?? 'please retry cleanup later.'}`;
          }
        } catch {
          message += ' The uploaded PDF remains in private workbook storage because cleanup could not be reached; retry cleanup later.';
        }
      }
      setError(message);
    } finally {
      setSaving(false);
      setUploading(false);
    }
  }

  return <section className="admin-panel admin-editor-panel">
    <div className="admin-panel-heading">
      <div><h2>{product ? 'Edit PDF details' : 'Add a new PDF'}</h2><p>Share a new resource with your English learners.</p></div>
    </div>
    <form className="admin-form admin-product-form" onSubmit={submit}>
      <label>PDF title<input name="productName" defaultValue={product?.productName} required maxLength={180} placeholder="e.g. Everyday English Grammar" /></label>
      {product?.productType === 'BUNDLE_PDF' ? <>
        <label>Learning level<input value="All Levels" readOnly /></label>
        <input type="hidden" name="skillLevel" value="ALL_LEVELS" />
      </> : <label>Learning level<select name="skillLevel" value={level} onChange={(event) => setLevel(event.target.value)}>{PUBLISHABLE_LEARNING_LEVELS.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>}
      <label className="full">Short description<textarea name="description" defaultValue={product?.description} required maxLength={2000} placeholder="What will learners practise in this workbook?" /></label>
      <label>Category<select name="category" defaultValue={product?.category ?? 'Other'}>{categories.map((category) => <option value={category} key={category}>{category}</option>)}</select></label>
      <div className="admin-price-fields">
        <label>Original price (₹)<input name="originalPrice" type="number" min="0.01" step="0.01" defaultValue={product ? Number(product.originalPrice || product.price) : ''} required /></label>
        <label>Selling price (₹)<input name="price" type="number" min="0.01" step="0.01" defaultValue={product ? Number(product.price) : ''} required /></label>
      </div>
      <div className="full admin-upload-field">
        <span className="admin-form-field-label">PDF file</span>
        <input ref={fileInput} className="admin-file-input" type="file" accept=".pdf,application/pdf" disabled={product?.productType === 'BUNDLE_PDF'} onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            if (!file.name.toLowerCase().endsWith('.pdf') || file.type !== 'application/pdf') {
              setSelectedFile(null);
              setError('Choose a valid PDF file.');
            } else if (file.size > MAX_PDF_UPLOAD_BYTES) {
              setSelectedFile(null);
              setError(`PDF must be ${MAX_PDF_UPLOAD_BYTES / (1024 * 1024)} MB or smaller.`);
            } else {
              setSelectedFile(file);
              setError('');
            }
          }
          event.currentTarget.value = '';
        }} />
        <button
          type="button"
          className={`admin-dropzone${dragging ? ' is-dragging' : ''}`}
          onClick={() => fileInput.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files[0];
            if (!file || product?.productType === 'BUNDLE_PDF') return;
            if (!file.name.toLowerCase().endsWith('.pdf') || file.type !== 'application/pdf') {
              setSelectedFile(null);
              setError('Choose a valid PDF file.');
            } else if (file.size > MAX_PDF_UPLOAD_BYTES) {
              setSelectedFile(null);
              setError(`PDF must be ${MAX_PDF_UPLOAD_BYTES / (1024 * 1024)} MB or smaller.`);
            } else {
              setSelectedFile(file);
              setError('');
            }
          }}
          disabled={product?.productType === 'BUNDLE_PDF'}
        >
          <span className="admin-upload-icon" aria-hidden="true">↑</span>
          <strong>{product?.productType === 'BUNDLE_PDF' ? 'Bundle files are managed through included workbooks' : 'Click to upload or drag and drop your PDF'}</strong>
          <small>PDF only · Up to {MAX_PDF_UPLOAD_BYTES / (1024 * 1024)} MB</small>
        </button>
        {selectedFile ? <span className="admin-file-meta">{selectedFile.name} · {formatBytes(selectedFile.size)}</span> : product?.pdfFileKey ? <span className="admin-file-meta">Current file: {product.pdfFileKey.split('/').pop()} · Choose a new PDF to replace it</span> : null}
        {uploading ? <span className="admin-upload-progress" role="status"><span style={{ width: `${uploadProgress}%` }} />Uploading… {uploadProgress}%</span> : null}
      </div>
      {error ? <p className="full admin-error" role="alert">{error}</p> : null}
      <div className="full admin-editor-actions">
        {product ? (
          <button className="admin-primary" type="submit" name="publish" value="draft" disabled={saving || uploading}>{saving ? 'Saving…' : 'Save changes'}</button>
        ) : (
          <>
            <button className="admin-secondary-button" type="submit" name="publish" value="draft" disabled={saving || uploading}>{saving ? 'Saving…' : 'Save as Draft'}</button>
            {canPublish ? <button className="admin-primary" type="submit" name="publish" value="published" disabled={saving || uploading}>{saving ? 'Saving…' : 'Publish PDF'}</button> : null}
          </>
        )}
        <button type="button" className="admin-cancel-button" onClick={() => onCancel ? onCancel() : router.push('/admin/products')} disabled={saving}>Cancel</button>
      </div>
    </form>
  </section>;
}
