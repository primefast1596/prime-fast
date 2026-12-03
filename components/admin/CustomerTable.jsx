'use client';

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { ORDER_STATUS_STYLES } from '@/components/admin/OrderTable';

function waHref(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const withCode = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${withCode}`;
}

export default function CustomerTable({ customers = [] }) {
  if (!customers.length) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-200 bg-white px-6 py-12 text-center text-sm text-neutral-500">
        No customer details yet. When someone places a WhatsApp order, their name, phone, and city
        will show up here.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-black/8 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-black/6 bg-neutral-50/80 text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">City / Pincode</th>
              <th className="px-4 py-3 font-medium">Orders</th>
              <th className="px-4 py-3 font-medium">Total Spent</th>
              <th className="px-4 py-3 font-medium">Last Order</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => {
              const phoneLink = waHref(c.phone);
              return (
                <tr key={c.id} className="border-t border-black/5 align-top">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-xs font-semibold text-neutral-700">
                        {(c.name || 'C').charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-neutral-900">{c.name || '—'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {phoneLink ? (
                      <a
                        href={phoneLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-[#16a34a] hover:underline"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {c.phone}
                      </a>
                    ) : (
                      <span className="text-neutral-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-neutral-700">{c.cityPincode || '—'}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-neutral-900">
                    {c.orderCount}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-neutral-900">
                    ₹{Number(c.totalSpent || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/orders/${c.lastOrderId}`}
                      className="font-medium text-neutral-900 underline-offset-2 hover:underline"
                    >
                      {c.lastOrderNumber}
                    </Link>
                    {c.lastOrderDate ? (
                      <p className="mt-0.5 text-xs text-neutral-500">{c.lastOrderDate}</p>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {c.lastStatus ? (
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          ORDER_STATUS_STYLES[c.lastStatus] ||
                          'border-neutral-200 bg-neutral-50 text-neutral-700'
                        }`}
                      >
                        {String(c.lastStatus).replace(/_/g, ' ')}
                      </span>
                    ) : (
                      <span className="text-neutral-400">—</span>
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
