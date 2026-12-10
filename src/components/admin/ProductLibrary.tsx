'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { LoadingState } from '@/components/common/LoadingState';
import { ProductEditor } from '@/components/admin/ProductEditor';

type ProductStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
type StatusFilter = 'all' | ProductStatus;
type LifecycleAction = 'publish' | 'unpublish' | 'archive' | 'restore';

type Product = {
  id: string;
  productName: string;
  slug: string;
  description: string;
  price: string;
  originalPrice: string;
  category: string;
  status: ProductStatus;
  archivedFromStatus: ProductStatus | null;
  pdfFileKey: string;
  productImage: string | null;
  productType: string;
  skillLevel: string;
  createdAt: string;
  _count: {
    orderItems: number;
    digitalDownloads: number;
    bundleComponents: number;
    includedInBundle: number;
  };
};

type ProductListResponse = {
  products: Product[];
  canManageLifecycle: boolean;
};

const levelLabel = (level: string) => ({
  BASIC: 'Basic',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
  BASIC_TO_INTERMEDIATE: 'Basic',
  INTERMEDIATE_TO_ADVANCED: 'Advanced',
  ALL_LEVELS: 'All Levels',
}[level] ?? 'Basic');

const statusLabel = (status: ProductStatus) => ({
  PUBLISHED: 'Published',
  DRAFT: 'Draft',
  ARCHIVED: 'Archived',
}[status]);

function hasProductHistory(product: Product) {
  return Object.values(product._count).some((count) => count > 0);
}

export function ProductLibrary({ initialSearch = '', initialNew = false, initialMessage = '' }: { initialSearch?: string; initialNew?: boolean; initialMessage?: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [viewing, setViewing] = useState<Product | null>(null);
  const [query, setQuery] = useState(initialSearch);
  const [level, setLevel] = useState('all');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(initialNew);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(initialMessage);
  const [loading, setLoading] = useState(true);
  const [canManageLifecycle, setCanManageLifecycle] = useState(false);
  const [updatingProductId, setUpdatingProductId] = useState<string | null>(null);
  const [updatingAction, setUpdatingAction] = useState<LifecycleAction | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch('/api/admin/products', { cache: 'no-store', signal });
    if (!response.ok) throw new Error('Unable to load PDFs.');
    return await response.json() as ProductListResponse;
  }, []);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const data = await load(signal);
      setProducts(data.products);
      setCanManageLifecycle(data.canManageLifecycle);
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
        const data = await load(controller.signal);
        if (!controller.signal.aborted) {
          setProducts(data.products);
          setCanManageLifecycle(data.canManageLifecycle);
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

  const categories = useMemo(
    () => Array.from(new Set(products.map((product) => product.category).filter(Boolean))).sort(),
    [products]
  );
  const statusCounts = useMemo(() => ({
    all: products.length,
    PUBLISHED: products.filter((product) => product.status === 'PUBLISHED').length,
    DRAFT: products.filter((product) => product.status === 'DRAFT').length,
    ARCHIVED: products.filter((product) => product.status === 'ARCHIVED').length,
  }), [products]);
  const filtered = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    return products
      .filter((product) => !searchTerm || [
        product.productName,
        product.slug,
        product.description,
        product.category,
        product.skillLevel,
      ].some((value) => value.toLowerCase().includes(searchTerm)))
      .filter((product) => level === 'all' || levelLabel(product.skillLevel) === level)
      .filter((product) => category === 'all' || product.category === category)
      .filter((product) => status === 'all' || product.status === status)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [products, query, level, category, status]);
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function permanentlyDelete(product: Product) {
    if (hasProductHistory(product)) {
      setError('This product has purchase or bundle history and cannot be permanently deleted. Unpublish it instead to remove it from the website while preserving customer access.');
      return;
    }
    if (!confirm(`Permanently delete “${product.productName}”? This cannot be undone.`)) return;
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, { method: 'DELETE' });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Could not delete PDF.');
      setMessage('PDF deleted. No purchase or customer history was affected.');
      setError('');
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete PDF.');
    }
  }

  async function changeLifecycle(product: Product, action: LifecycleAction) {
    setUpdatingProductId(product.id);
    setUpdatingAction(action);
    setError('');
    try {
      const response = await fetch(`/api/admin/products/${product.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const result = await response.json() as {
        error?: string;
        product?: { status: ProductStatus };
      };
      if (!response.ok) throw new Error(result.error ?? 'Could not change product status.');
      if (!result.product) throw new Error('The server did not return the updated product status.');

      const productName = product.productName;
      const expectedStatus: ProductStatus = action === 'publish'
        ? 'PUBLISHED'
        : action === 'unpublish'
          ? 'DRAFT'
          : action === 'archive'
            ? 'ARCHIVED'
            : product.archivedFromStatus === 'PUBLISHED'
              ? 'PUBLISHED'
              : 'DRAFT';
      if (result.product.status !== expectedStatus) {
        throw new Error('The server returned an unexpected product status.');
      }
      const successMessages: Record<LifecycleAction, string> = {
        publish: 'Published Successfully.',
        unpublish: 'Unpublished Successfully.',
        archive: `${productName} is archived and unavailable for purchase.`,
        restore: result.product.status === 'PUBLISHED'
          ? `${productName} is restored and published on the website.`
          : `${productName} is restored as a draft.`,
      };
      setMessage(successMessages[action]);
      await refresh();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not change product status.');
      return false;
    } finally {
      setUpdatingProductId(null);
      setUpdatingAction(null);
    }
  }

  function clearFilters() {
    setQuery('');
    setLevel('all');
    setCategory('all');
    setStatus('all');
    setPage(1);
  }

  function saveProduct(successMessage: string, saveError?: string) {
    setMessage(successMessage);
    setError(saveError ?? '');
    setShowForm(false);
    setEditing(null);
    void refresh();
    void refresh();
  }

  function selectStatus(nextStatus: StatusFilter) {
    setStatus(nextStatus);
    setPage(1);
  }

  return <>
    <div className="admin-page-head">
      <div><p className="admin-eyebrow">Your learning library</p><h1>My PDFs</h1><p>Manage your English-learning workbooks and publishing status.</p></div>
      <button className="admin-primary admin-upload-cta" onClick={() => { setEditing(null); setShowForm(true); }}><span aria-hidden="true">＋</span> Upload New PDF</button>
    </div>
    {message ? <p className="admin-success-message" role="status">{message}</p> : null}
    {error ? <p className="admin-error" role="alert">{error}</p> : null}
    {showForm ? <ProductEditor key={editing?.id ?? 'new'} product={editing} canPublish={canManageLifecycle} onCancel={() => { setShowForm(false); setEditing(null); }} onSaved={saveProduct} /> : null}
    <section className="admin-panel">
      <div className="admin-product-status-filters" role="group" aria-label="Filter products by status">
        <button type="button" className={`admin-product-status-filter${status === 'all' ? ' is-selected' : ''}`} aria-pressed={status === 'all'} onClick={() => selectStatus('all')}>All products <span>{statusCounts.all}</span></button>
        <button type="button" className={`admin-product-status-filter${status === 'PUBLISHED' ? ' is-selected' : ''}`} aria-pressed={status === 'PUBLISHED'} onClick={() => selectStatus('PUBLISHED')}>Published <span>{statusCounts.PUBLISHED}</span></button>
        <button type="button" className={`admin-product-status-filter${status === 'DRAFT' ? ' is-selected' : ''}`} aria-pressed={status === 'DRAFT'} onClick={() => selectStatus('DRAFT')}>Draft <span>{statusCounts.DRAFT}</span></button>
        <button type="button" className={`admin-product-status-filter${status === 'ARCHIVED' ? ' is-selected' : ''}`} aria-pressed={status === 'ARCHIVED'} onClick={() => selectStatus('ARCHIVED')}>Archived <span>{statusCounts.ARCHIVED}</span></button>
      </div>
      <div className="admin-toolbar admin-product-toolbar">
        <input aria-label="Search PDFs across all statuses" placeholder="Search PDF titles…" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
        <select aria-label="Filter by learning level" value={level} onChange={(event) => { setLevel(event.target.value); setPage(1); }}>
          <option value="all">All levels</option><option value="Basic">Basic</option><option value="Intermediate">Intermediate</option><option value="Advanced">Advanced</option><option value="All Levels">All Levels (bundle)</option>
        </select>
        <select aria-label="Filter by category" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
          <option value="all">All categories</option>{categories.map((value) => <option value={value} key={value}>{value}</option>)}
        </select>
        <button type="button" className="admin-clear-filters" onClick={clearFilters}>Clear filters</button>
      </div>
      {loading ? <LoadingState label="Loading workbook library" variant="table" /> : <>
      <div className="admin-table-wrap">
        <table className="admin-table admin-product-table">
          <thead><tr><th>PDF title</th><th>Level</th><th>Category</th><th>Price</th><th>Status</th><th>Date added</th><th>Actions</th></tr></thead>
          <tbody>{visible.map((product) => {
            const isUpdating = updatingProductId === product.id;
            const isLifecycleUpdating = updatingProductId !== null;
            return <tr key={product.id}>
              <td><strong>{product.productName}</strong></td>
              <td>{levelLabel(product.skillLevel)}</td>
              <td>{product.category || 'Other'}</td>
              <td><strong>₹{Number(product.price).toLocaleString('en-IN')}</strong>{Number(product.originalPrice) > Number(product.price) ? <small className="admin-original-price">₹{Number(product.originalPrice).toLocaleString('en-IN')}</small> : null}</td>
              <td><span className={`admin-status ${product.status.toLowerCase()}`}>{statusLabel(product.status)}</span></td>
              <td>{new Date(product.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
              <td><div className="admin-actions-row admin-product-actions">
                <button type="button" className="admin-action-link" onClick={() => setViewing(product)}>View</button>
                <button type="button" className="admin-action-link" onClick={() => { setEditing(product); setShowForm(true); }}>Edit</button>
                {canManageLifecycle ? product.status === 'PUBLISHED' ? <>
                  <button type="button" className="admin-lifecycle-button is-neutral" disabled={isLifecycleUpdating} onClick={() => void changeLifecycle(product, 'unpublish')}>
                    {isUpdating && updatingAction === 'unpublish' ? 'Unpublishing...' : 'Unpublish'}
                  </button>
                  <button type="button" className="admin-lifecycle-button is-warning" disabled={isLifecycleUpdating} onClick={() => void changeLifecycle(product, 'archive')}>
                    Archive
                  </button>
                </> : product.status === 'ARCHIVED' ? (
                  <button type="button" className="admin-lifecycle-button is-neutral" disabled={isLifecycleUpdating} onClick={() => void changeLifecycle(product, 'restore')}>
                    {isUpdating ? 'Updating…' : 'Restore'}
                  </button>
                ) : <>
                  <button type="button" className="admin-lifecycle-button is-positive" disabled={isLifecycleUpdating} onClick={() => void changeLifecycle(product, 'publish')}>
                    {isUpdating && updatingAction === 'publish' ? 'Publishing...' : 'Publish'}
                  </button>
                  <button type="button" className="admin-lifecycle-button is-warning" disabled={isLifecycleUpdating} onClick={() => void changeLifecycle(product, 'archive')}>
                    Archive
                  </button>
                </> : null}
                <button type="button" className="admin-danger" onClick={() => void permanentlyDelete(product)}>Delete</button>
              </div></td>
            </tr>;
          })}</tbody>
        </table>
        {visible.length === 0 ? <p className="admin-empty">No PDFs match your filters.</p> : null}
      </div>
      <div className="admin-pagination"><span>{filtered.length} of {products.length} PDFs</span><div><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {page} of {pageCount}</span><button disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</button></div></div>
      </>}
    </section>

    {viewing ? <div className="admin-modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setViewing(null); }}>
      <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-product-title">
        <button className="admin-modal-close" aria-label="Close PDF details" onClick={() => setViewing(null)}>×</button>
        <p className="admin-eyebrow">PDF details</p>
        <h2 id="admin-product-title">{viewing.productName}</h2>
        <p>{viewing.description}</p>
        <dl><div><dt>Learning level</dt><dd>{levelLabel(viewing.skillLevel)}</dd></div><div><dt>Category</dt><dd>{viewing.category || 'Other'}</dd></div><div><dt>Price</dt><dd>₹{Number(viewing.price).toLocaleString('en-IN')}</dd></div><div><dt>Status</dt><dd>{statusLabel(viewing.status)}</dd></div><div><dt>Uploaded file</dt><dd>{viewing.pdfFileKey.split('/').pop()}</dd></div></dl>
        <div className="admin-actions-row"><a className="admin-primary" href={`/api/admin/products/${viewing.id}`}>Open uploaded PDF</a>{viewing.status === 'PUBLISHED' ? <a className="admin-secondary-button" href={`/workbooks/${viewing.slug}`} target="_blank" rel="noreferrer">View on website</a> : null}</div>
      </section>
    </div> : null}

  </>;
}
