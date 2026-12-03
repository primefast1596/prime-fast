'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminFormSection from '@/components/admin/AdminFormSection';
import { ORDER_STATUSES, ORDER_STATUS_STYLES } from '@/components/admin/OrderTable';
import { api, shapeOrder } from '@/lib/apiClient';
import { notifyError, notifySaved } from '@/lib/adminNotify';

function waHref(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const withCode = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${withCode}`;
}

export default function AdminOrderDetails() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api(`/api/orders/${id}`)
      .then((data) => setOrder(shapeOrder(data)))
      .catch(() => setMissing(true));
  }, [id]);

  async function updateStatus(status) {
    setSaving(true);
    try {
      const updated = await api(`/api/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setOrder(shapeOrder(updated));
      notifySaved(true, 'Order status');
    } catch (err) {
      notifyError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (missing) return <p className="p-6">Order not found.</p>;
  if (!order) return <p className="p-6">Loading order…</p>;

  const phoneLink = waHref(order.customerPhone);
  const utmEntries = Object.entries(order.utm || {}).filter(([, val]) => Boolean(val));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={`Order ${order.orderNumber}`}
        description="WhatsApp order lead details and fulfillment status."
        action={
          <Link
            href="/admin/orders"
            className="inline-flex items-center justify-center rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-50"
          >
            Back to orders
          </Link>
        }
      />

      <AdminFormSection title="Customer & Order Details">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">Order ID</dt>
            <dd className="mt-1 text-sm font-semibold text-neutral-900">{order.orderNumber}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">Date</dt>
            <dd className="mt-1 text-sm font-medium text-neutral-900">{order.date}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">Total Amount</dt>
            <dd className="mt-1 text-sm font-semibold text-neutral-900">
              ₹{order.total.toLocaleString('en-IN')}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">Customer Name</dt>
            <dd className="mt-1 text-sm font-medium text-neutral-900">{order.customerName || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">Mobile (WhatsApp)</dt>
            <dd className="mt-1 text-sm font-medium">
              {phoneLink ? (
                <a
                  href={phoneLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#16a34a] hover:underline"
                >
                  <MessageCircle className="h-4 w-4" />
                  {order.customerPhone}
                </a>
              ) : (
                '—'
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">City / Pincode</dt>
            <dd className="mt-1 text-sm font-medium text-neutral-900">{order.cityPincode || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">Source</dt>
            <dd className="mt-1 text-sm font-medium capitalize text-neutral-900">
              {String(order.source || 'product_page').replace('_', ' ')}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">Status</dt>
            <dd className="mt-1">
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  ORDER_STATUS_STYLES[order.status] || 'border-neutral-200 bg-neutral-50 text-neutral-700'
                }`}
              >
                {ORDER_STATUSES.find((s) => s.value === order.status)?.label || order.status}
              </span>
            </dd>
          </div>
        </dl>

        <label className="mt-5 block text-sm font-medium text-neutral-800">
          Update status
          <select
            className="mt-1.5 w-full max-w-xs rounded-xl border border-neutral-200 px-3 py-2 text-sm"
            value={order.status}
            disabled={saving}
            onChange={(event) => updateStatus(event.target.value)}
          >
            {!ORDER_STATUSES.some((s) => s.value === order.status) ? (
              <option value={order.status}>{order.status}</option>
            ) : null}
            {ORDER_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </label>
      </AdminFormSection>

      {utmEntries.length > 0 ? (
        <AdminFormSection title="Attribution / UTM Data">
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {utmEntries.map(([key, val]) => (
              <div key={key} className="rounded-xl bg-neutral-50 px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">{key}</dt>
                <dd className="mt-0.5 break-all text-xs font-medium text-neutral-900">{val}</dd>
              </div>
            ))}
          </dl>
        </AdminFormSection>
      ) : null}

      <AdminFormSection title={`Ordered Items (${order.itemCount})`}>
        <ul className="space-y-2">
          {(order.items || []).map((item, index) => {
            const variantText =
              item.variant ||
              (Array.isArray(item.options) && item.options.length
                ? item.options.map((option) => `${option.name}: ${option.value}`).join(' · ')
                : '');
            return (
              <li key={`${item.sku || item.name}-${index}`} className="rounded-xl border border-black/8 px-4 py-3">
                <div className="flex items-start justify-between gap-3 text-sm">
                  <span className="font-medium text-neutral-900">{item.name}</span>
                  <span className="shrink-0 font-medium text-neutral-800">
                    ₹{Number(item.price || 0).toLocaleString('en-IN')} × {item.qty}
                  </span>
                </div>
                <p className="mt-1 text-xs text-neutral-500">
                  SKU {item.sku || '—'}
                  {variantText ? ` · ${variantText}` : ''}
                </p>
              </li>
            );
          })}
        </ul>
      </AdminFormSection>
    </div>
  );
}
