'use client';

import { FormEvent, useRef, useState } from 'react';

type Product = {
  id: string;
  productName: string;
  slug: string;
  description: string;
  price: string;
  originalPrice: string;
  category: string;
  isActive: boolean;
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

export function ProductEditor({ product, onCancel, onSaved }: { product: Product | null; onCancel: () => void; onSaved: (message: string) => void }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploadedKey, setUploadedKey] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function uploadPdf(file?: File) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') || file.type !== 'application/pdf') {
      setError('Choose a valid PDF file.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError('PDF must be 25 MB or smaller.');
      return;
    }

    setSelectedFile(file);
    setUploadedKey('');
    setError('');
    setUploadProgress(0);
    setUploading(true);

    const body = new FormData();
    body.append('file', file);
    const request = new XMLHttpRequest();
    request.open('POST', '/api/admin/uploads');
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      let result: { fileKey?: string; error?: string };
      try {
        result = JSON.parse(request.responseText);
      } catch {
        setError('The upload returned an invalid response. Please try again.');
        setUploading(false);
        return;
      }
      if (request.status < 200 || request.status >= 300 || !result.fileKey) {
        setError(result.error ?? 'Upload failed.');
        setUploading(false);
        return;
      }
      setUploadedKey(result.fileKey);
      setUploadProgress(100);
      setUploading(false);
    };
    request.onerror = () => {
      setError('Unable to upload PDF. Check your connection and try again.');
      setUploading(false);
    };
    request.send(body);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const publish = submitter?.value === 'published';
    const form = new FormData(event.currentTarget);
    const productName = String(form.get('productName') ?? '').trim();
    const price = Number(form.get('price'));
    const originalPrice = Number(form.get('originalPrice'));
    if (originalPrice < price) {
      setError('Original price must be equal to or higher than the selling price.');
      return;
    }
    if (!uploadedKey && !product?.pdfFileKey) {
      setError('Upload a PDF file before saving this product.');
      return;
    }

    setSaving(true);
    setError('');
    const payload = {
      productName,
      slug: product?.slug ?? productName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      description: form.get('description'),
      category: form.get('category'),
      skillLevel: form.get('skillLevel'),
      price,
      originalPrice,
      pdfFileKey: uploadedKey || product?.pdfFileKey,
      productImage: product?.productImage ?? null,
      productType: product?.productType ?? 'WORKBOOK_PDF',
      isActive: publish,
    };

    try {
      const response = await fetch(product ? `/api/admin/products/${product.id}` : '/api/admin/products', {
        method: product ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not save product.');
      onSaved(publish ? 'PDF published successfully.' : 'PDF saved as a draft.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save product.');
    } finally {
      setSaving(false);
    }
  }

  const levelDefault = product?.skillLevel === 'ADVANCED' || product?.skillLevel === 'INTERMEDIATE_TO_ADVANCED'
    ? product.skillLevel === 'ADVANCED' ? 'ADVANCED' : 'INTERMEDIATE'
    : product?.skillLevel === 'INTERMEDIATE' ? 'INTERMEDIATE' : 'BASIC';

  return <section className="admin-panel admin-editor-panel">
    <div className="admin-panel-heading">
      <div><h2>{product ? 'Edit PDF details' : 'Add a new PDF'}</h2><p>Share a new resource with your English learners.</p></div>
    </div>
    <form className="admin-form admin-product-form" onSubmit={submit}>
      <label>PDF title<input name="productName" defaultValue={product?.productName} required maxLength={180} placeholder="e.g. Everyday English Grammar" /></label>
      <label>Learning level<select name="skillLevel" defaultValue={levelDefault}><option value="BASIC">Basic</option><option value="INTERMEDIATE">Intermediate</option><option value="ADVANCED">Advanced</option></select></label>
      <label className="full">Short description<textarea name="description" defaultValue={product?.description} required maxLength={2000} placeholder="What will learners practise in this workbook?" /></label>
      <label>Category<select name="category" defaultValue={product?.category ?? 'Other'}>{categories.map((category) => <option value={category} key={category}>{category}</option>)}</select></label>
      <div className="admin-price-fields">
        <label>Original price (₹)<input name="originalPrice" type="number" min="0" step="0.01" defaultValue={product ? Number(product.originalPrice || product.price) : ''} required /></label>
        <label>Selling price (₹)<input name="price" type="number" min="0" step="0.01" defaultValue={product ? Number(product.price) : ''} required /></label>
      </div>
      <div className="full admin-upload-field">
        <span className="admin-form-field-label">PDF file</span>
        <input ref={fileInput} className="admin-file-input" type="file" accept=".pdf,application/pdf" onChange={(event) => { uploadPdf(event.target.files?.[0]); event.currentTarget.value = ''; }} />
        <button
          type="button"
          className={`admin-dropzone${dragging ? ' is-dragging' : ''}`}
          onClick={() => fileInput.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => { event.preventDefault(); setDragging(false); uploadPdf(event.dataTransfer.files[0]); }}
        >
          <span className="admin-upload-icon" aria-hidden="true">↑</span>
          <strong>Click to upload or drag and drop your PDF</strong>
          <small>PDF only · Up to 25 MB</small>
        </button>
        {selectedFile ? <span className="admin-file-meta">{selectedFile.name} · {formatBytes(selectedFile.size)}</span> : product?.pdfFileKey ? <span className="admin-file-meta">Current file: {product.pdfFileKey.split('/').pop()} · Choose a new PDF to replace it</span> : null}
        {uploading ? <span className="admin-upload-progress" role="status"><span style={{ width: `${uploadProgress}%` }} />Uploading… {uploadProgress}%</span> : null}
        <input type="hidden" name="pdfFileKey" value={uploadedKey || product?.pdfFileKey || ''} />
      </div>
      {error ? <p className="full admin-error" role="alert">{error}</p> : null}
      <div className="full admin-editor-actions">
        <button className="admin-secondary-button" type="submit" name="publish" value="draft" disabled={saving || uploading}>{saving ? 'Saving…' : 'Save as Draft'}</button>
        <button className="admin-primary" type="submit" name="publish" value="published" disabled={saving || uploading}>{saving ? 'Saving…' : 'Publish PDF'}</button>
        <button type="button" className="admin-cancel-button" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>
    </form>
  </section>;
}
