'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ProductTable from '@/components/admin/ProductTable';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import ProductBulkUpload from '@/components/admin/ProductBulkUpload';
import { api, shapeProduct } from '@/lib/apiClient';
import { notifyDeleted, notifyError } from '@/lib/adminNotify';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);

  const load = () => {
    api('/api/products?limit=100')
      .then((data) => setProducts((data.products || []).map(shapeProduct)))
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description="Manage catalog items, stock, and pricing."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <ProductBulkUpload onDone={load} onReport={setReport} />
            <Link
              href="/admin/products/create"
              className="inline-flex items-center justify-center rounded-xl bg-neutral-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
            >
              + Add product
            </Link>
          </div>
        }
      />
      {report ? (
        <div className="mb-6 rounded-2xl border border-black/8 bg-white px-4 py-3 text-sm text-neutral-800">
          <p className="font-medium text-neutral-950">
            {report.created} products added, {report.updated} updated
            {report.categoriesCreated ? `, ${report.categoriesCreated} categories created` : ''}.
            {report.skippedExamples ? ` ${report.skippedExamples} example rows skipped.` : ''}
          </p>
          {report.errors?.length ? (
            <ul className="mt-2 space-y-1 text-red-700">
              {report.errors.map((item) => (
                <li key={`${item.sheet}-${item.row}-${item.message}`}>
                  {item.sheet} row {item.row}: {item.message}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
      <ProductTable
        products={products}
        onDelete={async (id) => {
          try {
            await api(`/api/products/${id}`, { method: 'DELETE' });
            notifyDeleted('Product');
            load();
          } catch (err) {
            notifyError(err.message);
            setError(err.message);
          }
        }}
      />
    </div>
  );
}
