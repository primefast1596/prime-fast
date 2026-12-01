'use client';

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';

export const ORDER_STATUSES = [
  { value: 'whatsapp_initiated', label: 'WhatsApp Initiated' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const ORDER_STATUS_STYLES = {
  whatsapp_initiated: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  dispatched: 'bg-violet-50 text-violet-800 border-violet-200',
  delivered: 'bg-green-50 text-green-800 border-green-200',
  cancelled: 'bg-red-50 text-red-800 border-red-200',
  // Legacy
  Delivered: 'bg-green-50 text-green-800 border-green-200',
  Shipped: 'bg-violet-50 text-violet-800 border-violet-200',
  Paid: 'bg-sky-50 text-sky-800 border-sky-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Cancelled: 'bg-red-50 text-red-800 border-red-200',
};

function waHref(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const withCode = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${withCode}`;
}

function itemSummary(item) {
  const variant =
    item.variant ||
    (Array.isArray(item.options) && item.options.length
      ? item.options.map((o) => `${o.name}: ${o.value}`).join(', ')
      : '');
  return `${item.name}${variant ? ` (${variant})` : ''} × ${item.qty || 1}`;
}

export default function OrderTable({ orders = [], onStatusChange }) {
  if (!orders.length) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-200 bg-white px-6 py-12 text-center text-sm text-neutral-500">
        No WhatsApp orders yet. Orders placed from product pages or cart will appear here.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-black/8 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-black/6 bg-neutral-50/80 text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Order ID</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">City / Pincode</th>
              <th className="px-4 py-3 font-medium">Items &amp; Variants</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">UTM Source</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => {
              const phoneLink = waHref(o.customerPhone);
              const itemsList = Array.isArray(o.items) ? o.items : [];
              return (
                <tr key={o.id} className="border-t border-black/5 align-top">
                  <td className="whitespace-nowrap px-4 py-3">
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="font-semibold text-neutral-900 underline-offset-2 hover:underline"
                    >
                      {o.orderNumber || o.id}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-neutral-600">{o.date}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-neutral-900">{o.customerName || '—'}</p>
                    {phoneLink ? (
                      <a
                        href={phoneLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#16a34a] hover:underline"
                      >
                        <MessageCircle className="h-3 w-3" />
                        {o.customerPhone}
                      </a>
                    ) : (
                      <span className="text-xs text-neutral-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-neutral-700">{o.cityPincode || '—'}</td>
                  <td className="max-w-xs px-4 py-3 text-xs text-neutral-700">
                    {itemsList.length ? (
                      <ul className="space-y-1">
                        {itemsList.slice(0, 3).map((item, idx) => (
                          <li key={`${item.sku || item.name}-${idx}`} className="leading-snug">
                            {itemSummary(item)}
                          </li>
                        ))}
                        {itemsList.length > 3 ? (
                          <li className="text-neutral-400">+{itemsList.length - 3} more</li>
                        ) : null}
                      </ul>
                    ) : (
                      <span>{o.itemCount || 0} items</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-neutral-900">
                    ₹{Number(o.total || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-neutral-600">
                    {o.utm?.utm_source || (o.utm?.fbclid ? 'meta_ads' : o.utm?.gclid ? 'google_ads' : '—')}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {onStatusChange ? (
                      <select
                        aria-label={`Status for ${o.orderNumber || o.id}`}
                        value={o.status}
                        onChange={(e) => onStatusChange(o.id, e.target.value)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium outline-none ${
                          ORDER_STATUS_STYLES[o.status] || 'border-neutral-200 bg-neutral-50 text-neutral-700'
                        }`}
                      >
                        {!ORDER_STATUSES.some((s) => s.value === o.status) ? (
                          <option value={o.status}>{o.status}</option>
                        ) : null}
                        {ORDER_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          ORDER_STATUS_STYLES[o.status] || 'border-neutral-200 bg-neutral-50 text-neutral-700'
                        }`}
                      >
                        {o.status}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
