'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MessageCircle, X, ShieldCheck, Loader2 } from 'lucide-react';
import { lockBodyScroll } from '@/lib/scrollLock';
import { api } from '@/lib/apiClient';
import { useCatalog } from '@/components/user/CatalogProvider';

const CUSTOMER_STORAGE_KEY = 'pfev_customer_info';
const UTM_STORAGE_KEY = 'pfev_utm';

function readSavedCustomer() {
  if (typeof window === 'undefined') return { name: '', phone: '', cityPincode: '' };
  try {
    const raw = window.localStorage.getItem(CUSTOMER_STORAGE_KEY);
    if (!raw) return { name: '', phone: '', cityPincode: '' };
    const parsed = JSON.parse(raw);
    return {
      name: String(parsed?.name || ''),
      phone: String(parsed?.phone || ''),
      cityPincode: String(parsed?.cityPincode || ''),
    };
  } catch {
    return { name: '', phone: '', cityPincode: '' };
  }
}

function saveCustomerInfo(info) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(info));
  } catch {
    /* ignore storage quota errors */
  }
}

function readStoredUtm() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (raw) return JSON.parse(raw) || {};
  } catch {
    /* ignore */
  }
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'fbclid', 'gclid'];
  const out = {};
  keys.forEach((key) => {
    try {
      const val = window.sessionStorage.getItem(key);
      if (val) out[key] = val;
    } catch {
      /* ignore */
    }
  });
  return out;
}

function cleanPhone(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

function formatMoney(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

function buildWhatsAppMessage({ orderNumber, customer, items, totalAmount, source }) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const lines = [
    `Hello Prime Fast EV! I'd like to place an order.`,
    ``,
    `*Order ID:* ${orderNumber}`,
    `*Name:* ${customer.name}`,
    `*Phone:* ${customer.phone}`,
    `*City / Pincode:* ${customer.cityPincode}`,
    ``,
    `*Order Items:*`,
  ];

  items.forEach((item, index) => {
    const variantPart = item.variant ? ` (${item.variant})` : '';
    const skuPart = item.sku ? ` [SKU: ${item.sku}]` : '';
    const lineTotal = Number(item.price || 0) * Number(item.qty || 1);
    lines.push(
      `${index + 1}. ${item.name}${variantPart}${skuPart} — Qty: ${item.qty} × ${formatMoney(item.price)} = ${formatMoney(lineTotal)}`,
    );
  });

  if (source === 'product_page' && items.length === 1 && items[0]?.slug && origin) {
    lines.push(`*Product Link:* ${origin}/products/${items[0].slug}`);
  }

  lines.push(``);
  lines.push(`*Total Amount:* ${formatMoney(totalAmount)}`);
  lines.push(`Please confirm availability and delivery timeline.`);

  return lines.join('\n');
}

function WhatsAppOrderDialog({
  onClose,
  items = [],
  totalAmount = 0,
  source = 'product_page',
}) {
  const { clearCart } = useCatalog();
  const [name, setName] = useState(() => readSavedCustomer().name);
  const [phone, setPhone] = useState(() => readSavedCustomer().phone);
  const [cityPincode, setCityPincode] = useState(() => readSavedCustomer().cityPincode);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unlock = lockBodyScroll();
    function onKeyDown(event) {
      if (event.key === 'Escape' && !submitting) onClose?.();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      unlock();
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, submitting]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const digitsPhone = cleanPhone(phone);
    const trimmedCity = cityPincode.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^\d{10}$/.test(digitsPhone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (trimmedCity.length < 2) {
      setError('Please enter your city or pincode.');
      return;
    }
    if (!items.length) {
      setError('No items selected for order.');
      return;
    }

    setSubmitting(true);
    try {
      const customer = {
        name: trimmedName,
        phone: digitsPhone,
        cityPincode: trimmedCity,
      };
      saveCustomerInfo(customer);

      const utm = readStoredUtm();

      // 1. Save order lead in MongoDB
      const created = await api('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer,
          items,
          totalAmount: Number(totalAmount || 0),
          source,
          utm,
        }),
      });
      const orderNumber = created?.orderNumber || `PFEV-${String(Date.now()).slice(-4)}`;

      // 2. Fire Meta Pixel Lead event
      if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
        window.fbq('track', 'Lead', {
          value: Number(totalAmount || 0),
          currency: 'INR',
        });
      }

      // 3. Fetch active WhatsApp number from StoreProfile (fallback to env)
      let whatsappNumber = String(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/\D/g, '');
      try {
        const profile = await api('/api/store-profile');
        const fromDb = String(profile?.whatsappNumber || '').replace(/\D/g, '');
        if (fromDb) whatsappNumber = fromDb;
      } catch {
        /* fallback to env */
      }

      if (!whatsappNumber) {
        setError('WhatsApp order number is not configured yet. Please contact store support.');
        setSubmitting(false);
        return;
      }

      // 4. Build WhatsApp message & redirect URL
      const message = buildWhatsAppMessage({
        orderNumber,
        customer,
        items,
        totalAmount,
        source,
      });
      const waUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

      // 5. Clear local cart if ordered from cart
      if (source === 'cart') {
        await clearCart();
      }

      onClose?.();
      window.location.href = waUrl;
    } catch (err) {
      setError(err?.message || 'Could not initiate WhatsApp order. Please try again.');
      setSubmitting(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close WhatsApp order modal"
        onClick={() => !submitting && onClose?.()}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-order-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.24)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] bg-[#111827] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25D366]/20 text-[#25D366]">
              <MessageCircle className="h-5 w-5" />
            </span>
            <div>
              <h2 id="wa-order-title" className="text-base font-semibold leading-snug">
                Order on WhatsApp
              </h2>
              <p className="text-xs text-white/70">Fast confirmation &amp; dispatch across India</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => !submitting && onClose?.()}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-5">
          {/* Compact order summary */}
          <div className="mb-5 rounded-xl border border-black/[0.06] bg-[#F8FAFC] p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <span>Order Summary ({items.reduce((s, i) => s + (i.qty || 1), 0)} items)</span>
              <span className="text-sm font-bold text-[#18181B]">{formatMoney(totalAmount)}</span>
            </div>
            <ul className="max-h-28 space-y-1.5 overflow-y-auto text-xs text-neutral-700">
              {items.map((item, idx) => (
                <li key={`${item.productId || item.name}-${idx}`} className="flex items-start justify-between gap-2">
                  <span className="min-w-0 flex-1 truncate">
                    {item.name}
                    {item.variant ? <span className="text-neutral-500"> · {item.variant}</span> : null}
                    <span className="text-neutral-500"> × {item.qty}</span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatMoney(Number(item.price || 0) * Number(item.qty || 1))}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="wa-full-name" className="mb-1.5 block text-xs font-semibold text-neutral-800">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="wa-full-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rajesh Kumar"
                autoComplete="name"
                className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 outline-none transition focus:border-[var(--theme-primary)] focus:ring-2 focus:ring-[var(--theme-primary)]/20"
              />
            </div>

            <div>
              <label htmlFor="wa-phone" className="mb-1.5 block text-xs font-semibold text-neutral-800">
                Mobile Number (WhatsApp) <span className="text-red-500">*</span>
              </label>
              <input
                id="wa-phone"
                type="tel"
                inputMode="numeric"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                autoComplete="tel"
                className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 outline-none transition focus:border-[var(--theme-primary)] focus:ring-2 focus:ring-[var(--theme-primary)]/20"
              />
            </div>

            <div>
              <label htmlFor="wa-city" className="mb-1.5 block text-xs font-semibold text-neutral-800">
                City / Pincode <span className="text-red-500">*</span>
              </label>
              <input
                id="wa-city"
                type="text"
                required
                value={cityPincode}
                onChange={(e) => setCityPincode(e.target.value)}
                placeholder="e.g. Pune, 411001"
                autoComplete="postal-code"
                className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 outline-none transition focus:border-[var(--theme-primary)] focus:ring-2 focus:ring-[var(--theme-primary)]/20"
              />
            </div>
          </div>

          {error ? (
            <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1ebe5d] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Opening WhatsApp…
              </>
            ) : (
              <>
                <MessageCircle className="h-4 w-4" />
                Continue to WhatsApp
              </>
            )}
          </button>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
            No advance payment needed right now. Confirm directly on WhatsApp.
          </p>
        </form>
      </div>
    </div>,
    document.body,
  );
}

export default function WhatsAppOrderModal({ isOpen, ...props }) {
  if (!isOpen || typeof document === 'undefined') return null;
  return <WhatsAppOrderDialog {...props} />;
}
