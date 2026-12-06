'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { LoadingState } from '@/components/common/LoadingState';
import { ProductEditor } from '@/components/admin/ProductEditor';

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
  createdAt: string;
  _count: { orderItems: number; digitalDownloads: number };
};

const levelLabel = (level: string) => ({
  BASIC: 'Basic',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
  BASIC_TO_INTERMEDIATE: 'Basic',
  INTERMEDIATE_TO_ADVANCED: 'Advanced',
  ALL_LEVELS: 'All Levels',
}[level] ?? 'Basic');

export function ProductLibrary({ initialSearch = '', initialNew = false, initialMessage = '' }: { initialSearch?: string; initialNew?: boolean; initialMessage?: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [viewing, setViewing] = useState<Product | null>(null);
  const [query, setQuery] = useState(initialSearch);
  const [level, setLevel] = useState('all');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(initialNew);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(initialMessage);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch('/api/admin/products', { cache: 'no-store', signal });
    if (!response.ok) throw new Error('Unable to load PDFs.');
    const data = await response.json() as { products: Product[] };
    return data.products;
  }, []);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      setProducts(await load(signal));
      setError('');
    } catch (cause) {
      if (signal?.aborted) return;
      setError(cause instanceof Error ? cause.message : 'Unable to load PDFs.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    const controller = new AbortController();
    async function initialize() {
      try {
        const loadedProducts = await load(controller.signal);
        if (!controller.signal.aborted) {
          setProducts(loadedProducts);
          setError('');
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : 'Unable to load PDFs.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void initialize();
    return () => controller.abort();
  }, [load]);

  const categories = useMemo(() => Array.from(new Set(products.map((product) => product.category).filter(Boolean))).sort(), [products]);
  const filtered = useMemo(() => products
    .filter((product) => product.productName.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((product) => level === 'all' || levelLabel(product.skillLevel) === level)
    .filter((product) => category === 'all' || product.category === category)
    .filter((product) => status === 'all' || (status === 'published' ? product.isActive : !product.isActive))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()), [products, query, level, category, status]);
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function permanentlyDelete(product: Product) {
    if (!confirm(`Delete “${product.productName}”? Historical sales records will be preserved. Products with sales history cannot be permanently deleted; archive them instead.`)) return;
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not delete PDF.');
      setMessage('PDF deleted. Historical sales records were not changed.');
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete PDF.');
    }
  }

  function clearFilters() {
    setQuery('');
    setLevel('all');
    setCategory('all');
    setStatus('all');
    setPage(1);
  }

  function saveProduct(successMessage: string) {
    setMessage(successMessage);
    setError('');
    setShowForm(false);
    setEditing(null);
    void refresh();
  }

  return <>
    <div className="admin-page-head">
      <div><p className="admin-eyebrow">Your learning library</p><h1>My PDFs</h1><p>Manage your English-learning workbooks and publishing status.</p></div>
      <button className="admin-primary admin-upload-cta" onClick={() => { setEditing(null); setShowForm(true); }}><span aria-hidden="true">＋</span> Upload New PDF</button>
    </div>
    {message ? <p className="admin-success-message" role="status">{message}</p> : null}
    {error ? <p className="admin-error" role="alert">{error}</p> : null}
    {showForm ? <ProductEditor key={editing?.id ?? 'new'} product={editing} onCancel={() => { setShowForm(false); setEditing(null); }} onSaved={saveProduct} /> : null}
    <section className="admin-panel">
      <div className="admin-toolbar admin-product-toolbar">
        <input aria-label="Search PDFs by title" placeholder="Search PDF titles…" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
        <select aria-label="Filter by learning level" value={level} onChange={(event) => { setLevel(event.target.value); setPage(1); }}>
          <option value="all">All levels</option><option value="Basic">Basic</option><option value="Intermediate">Intermediate</option><option value="Advanced">Advanced</option><option value="All Levels">All Levels (bundle)</option>
        </select>
        <select aria-label="Filter by category" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
          <option value="all">All categories</option>{categories.map((value) => <option value={value} key={value}>{value}</option>)}
        </select>
        <select aria-label="Filter by publication status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option>
        </select>
        <button type="button" className="admin-clear-filters" onClick={clearFilters}>Clear filters</button>
      </div>
      {loading ? <LoadingState label="Loading workbook library" variant="table" /> : <>
      <div className="admin-table-wrap">
        <table className="admin-table admin-product-table">
          <thead><tr><th>PDF title</th><th>Level</th><th>Category</th><th>Price</th><th>Status</th><th>Date added</th><th>Actions</th></tr></thead>
          <tbody>{visible.map((product) => <tr key={product.id}>
            <td><strong>{product.productName}</strong></td>
            <td>{levelLabel(product.skillLevel)}</td>
            <td>{product.category || 'Other'}</td>
            <td><strong>₹{Number(product.price).toLocaleString('en-IN')}</strong>{Number(product.originalPrice) > Number(product.price) ? <small className="admin-original-price">₹{Number(product.originalPrice).toLocaleString('en-IN')}</small> : null}</td>
            <td><span className={`admin-status ${product.isActive ? '' : 'draft'}`}>{product.isActive ? 'Published' : 'Draft'}</span></td>
            <td>{new Date(product.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
            <td><div className="admin-actions-row admin-product-actions">
              <button className="admin-action-link" onClick={() => setViewing(product)}>View</button>
              <button className="admin-action-link" onClick={() => { setEditing(product); setShowForm(true); }}>Edit</button>
              <button className="admin-danger" onClick={() => void permanentlyDelete(product)}>Delete</button>
            </div></td>
          </tr>)}</tbody>
        </table>
        {visible.length === 0 ? <p className="admin-empty">No PDFs match your filters.</p> : null}
      </div>
      <div className="admin-pagination"><span>{filtered.length} PDFs</span><div><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {page} of {pageCount}</span><button disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</button></div></div>
      </>}
    </section>

    {viewing ? <div className="admin-modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setViewing(null); }}>
      <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-product-title">
        <button className="admin-modal-close" aria-label="Close PDF details" onClick={() => setViewing(null)}>×</button>
        <p className="admin-eyebrow">PDF details</p>
        <h2 id="admin-product-title">{viewing.productName}</h2>
        <p>{viewing.description}</p>
        <dl><div><dt>Learning level</dt><dd>{levelLabel(viewing.skillLevel)}</dd></div><div><dt>Category</dt><dd>{viewing.category || 'Other'}</dd></div><div><dt>Price</dt><dd>₹{Number(viewing.price).toLocaleString('en-IN')}</dd></div><div><dt>Status</dt><dd>{viewing.isActive ? 'Published' : 'Draft'}</dd></div><div><dt>Uploaded file</dt><dd>{viewing.pdfFileKey.split('/').pop()}</dd></div></dl>
        <div className="admin-actions-row"><a className="admin-primary" href={`/api/admin/products/${viewing.id}`}>Open uploaded PDF</a>{viewing.isActive ? <a className="admin-secondary-button" href={`/workbooks/${viewing.slug}`} target="_blank" rel="noreferrer">View on website</a> : null}</div>
      </section>
    </div> : null}
  </>;
}
