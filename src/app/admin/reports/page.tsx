import Link from 'next/link';

const reports = [
  ['Sales and orders', 'Revenue, order state, and products for each order.', 'orders'],
  ['PDF product library', 'Product status, price, sales-line count, and download access records.', 'products'],
  ['Customer accounts', 'Registered customers and order counts.', 'customers'],
];

export default function ReportsPage() {
  return <>
    <div className="admin-page-head"><div><h1>Reports & Exports</h1><p>Download current records as Excel-compatible CSV files.</p></div></div>
    <section className="admin-report-grid">
      {reports.map(([title, description, type]) => <article className="admin-card" key={type}>
        <h2>{title}</h2><p>{description}</p>
        <Link className="admin-primary" href={`/api/admin/reports?type=${type}`}>Download CSV</Link>
      </article>)}
    </section>
    <p className="admin-note">Reports reflect the records currently stored in the database. Refund reporting is not available because this project schema does not yet record refund transactions.</p>
  </>;
}
