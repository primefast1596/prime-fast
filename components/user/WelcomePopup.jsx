'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ChevronDown, Store, X, Zap } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { lockBodyScroll } from '@/lib/scrollLock';

const SEEN_KEY = 'pfev_welcome_popup';
const LEAD_KEY = 'pfev_welcome_lead';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

const OPTIONS = [
  {
    id: 'dealership',
    title: 'Book your Dealership',
    hint: 'Become a Prime Fast partner',
    message: 'Hello Prime Fast EV! I want to book a dealership.',
    icon: Store,
  },
  {
    id: 'scooty',
    title: 'Book the Scooty Container',
    hint: 'Reserve yours now',
    message: 'Hello Prime Fast EV! I want to book the Scooty Container.',
    icon: Zap,
  },
];

const inputClass =
  'h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 outline-none transition focus:border-[var(--theme-primary)] focus:ring-2 focus:ring-[var(--theme-primary)]/20';

function readSavedLead() {
  if (typeof window === 'undefined') return { name: '', state: '', phone: '' };
  try {
    const raw = window.localStorage.getItem(LEAD_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    let customer = {};
    try {
      customer = JSON.parse(window.localStorage.getItem('pfev_customer_info') || '{}') || {};
    } catch {
      customer = {};
    }
    return {
      name: String(parsed?.name || customer?.name || ''),
      state: String(parsed?.state || ''),
      phone: String(parsed?.phone || customer?.phone || '').replace(/\D/g, '').slice(-10),
    };
  } catch {
    return { name: '', state: '', phone: '' };
  }
}

function saveLead(lead) {
  try {
    window.localStorage.setItem(LEAD_KEY, JSON.stringify(lead));
  } catch {
    /* ignore */
  }
}

function buildMessage(option, lead) {
  return [
    option.message,
    '',
    `*Name:* ${lead.name}`,
    `*State:* ${lead.state}`,
    `*Number:* ${lead.phone}`,
  ].join('\n');
}

export default function WelcomePopup() {
  const router = useRouter();
  const formRef = useRef(null);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [name, setName] = useState('');
  const [stateName, setStateName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const selected = OPTIONS.find((option) => option.id === selectedId) || null;

  useEffect(() => {
    setMounted(true);
    const saved = readSavedLead();
    setName(saved.name);
    setStateName(saved.state);
    setPhone(saved.phone);
    try {
      if (window.sessionStorage.getItem(SEEN_KEY) === '1') return;
    } catch {
      /* private mode */
    }
    const timer = window.setTimeout(() => setOpen(true), 5000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    return lockBodyScroll();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!selected) return;
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selected]);

  function remember() {
    try {
      window.sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* ignore */
    }
  }

  function close() {
    remember();
    setLeaving(true);
    window.setTimeout(() => {
      setOpen(false);
      setLeaving(false);
    }, 220);
  }

  function choose(option) {
    if (busy) return;
    setSelectedId(option.id);
    setError('');
  }

  async function submitLead(event) {
    event.preventDefault();
    if (busy || !selected) return;

    const trimmedName = name.trim();
    const digits = phone.replace(/\D/g, '');
    if (trimmedName.length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!stateName) {
      setError('Please select your state.');
      return;
    }
    if (!/^\d{10}$/.test(digits)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    const lead = { name: trimmedName, state: stateName, phone: digits };
    setError('');
    setBusy(true);
    saveLead(lead);
    remember();

    let number = '';
    try {
      const response = await fetch('/api/store-profile');
      const json = await response.json();
      number = String(json?.data?.whatsappNumber || '').replace(/\D/g, '');
    } catch {
      number = '';
    }

    if (number) {
      const message = buildMessage(selected, lead);
      window.open(
        `https://wa.me/${number}?text=${encodeURIComponent(message)}`,
        '_blank',
        'noopener,noreferrer',
      );
      close();
      return;
    }

    router.push('/contact');
    close();
  }

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className={`welcome-backdrop fixed inset-0 z-[80] flex overflow-y-auto bg-[#14181F]/55 p-4 backdrop-blur-[3px] ${leaving ? 'is-leaving' : ''}`}
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-popup-title"
        className={`welcome-card relative m-auto w-full max-w-[420px] overflow-hidden rounded-3xl bg-white shadow-[0_30px_80px_rgba(20,24,31,0.35)] ${leaving ? 'is-leaving' : ''}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-[radial-gradient(circle_at_top,color-mix(in_srgb,var(--theme-primary)_28%,white),transparent_70%)]" />
        <button
          type="button"
          onClick={close}
          className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-neutral-700 shadow-sm transition hover:bg-white hover:text-neutral-950"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative px-6 pb-6 pt-8 text-center sm:px-8">
          <div className="welcome-rise relative mx-auto mb-5 flex h-[88px] w-[88px] items-center justify-center">
            <span className="welcome-glow absolute inset-0 rounded-full bg-[var(--theme-primary)]/25 blur-md" />
            <span className="relative flex h-[76px] w-[76px] items-center justify-center overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-[0_10px_30px_rgba(174,147,103,0.28)]">
              <Image
                src={BRAND.logo.light}
                alt={BRAND.name}
                width={120}
                height={120}
                priority
                className="h-auto w-full object-contain p-1.5"
              />
            </span>
          </div>

          <p className="welcome-rise welcome-rise-delay-1 text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--theme-primary)]">
            {BRAND.shortName}
          </p>
          <h2
            id="welcome-popup-title"
            className="welcome-rise welcome-rise-delay-2 mt-3 text-[1.55rem] font-semibold leading-snug tracking-tight text-neutral-950 sm:text-[1.7rem]"
          >
            Book your Dealership or Book the Scooty Container Now
          </h2>
          <p className="welcome-rise welcome-rise-delay-2 mt-2 text-sm text-neutral-500">
            {selected
              ? 'Add your details. We will send them on WhatsApp with your booking.'
              : 'Pick one, then share your name, state and number.'}
          </p>

          <div className="welcome-rise welcome-rise-delay-3 mt-6 grid gap-3 text-left">
            {OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = selectedId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  disabled={busy}
                  onClick={() => choose(option)}
                  className={`group flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition hover:-translate-y-0.5 disabled:opacity-70 ${
                    active
                      ? 'border-[var(--theme-primary)] bg-white shadow-[0_10px_24px_rgba(174,147,103,0.18)]'
                      : 'border-black/[0.06] bg-[#F8FAFC] hover:border-[var(--theme-primary)] hover:bg-white hover:shadow-[0_10px_24px_rgba(174,147,103,0.18)]'
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--theme-primary)] text-white transition group-hover:scale-105">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-neutral-950">{option.title}</span>
                    <span className="block text-xs text-neutral-500">{option.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {selected ? (
            <form ref={formRef} onSubmit={submitLead} className="welcome-rise mt-4 space-y-3 text-left">
              <div>
                <label htmlFor="welcome-name" className="mb-1.5 block text-xs font-semibold text-neutral-800">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="welcome-name"
                  type="text"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your full name"
                  autoComplete="name"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="welcome-state" className="mb-1.5 block text-xs font-semibold text-neutral-800">
                  State <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    id="welcome-state"
                    required
                    value={stateName}
                    onChange={(event) => setStateName(event.target.value)}
                    className={`${inputClass} appearance-none pr-10`}
                  >
                    <option value="">Select your state</option>
                    {INDIAN_STATES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                </div>
              </div>

              <div>
                <label htmlFor="welcome-phone" className="mb-1.5 block text-xs font-semibold text-neutral-800">
                  Number <span className="text-red-500">*</span>
                </label>
                <input
                  id="welcome-phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile number"
                  autoComplete="tel"
                  className={inputClass}
                />
              </div>

              {error ? (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>
              ) : null}

              <button
                type="submit"
                disabled={busy}
                className="flex h-12 w-full items-center justify-center rounded-2xl bg-[var(--theme-primary)] text-sm font-semibold text-white shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {busy ? 'Opening WhatsApp…' : 'Continue on WhatsApp'}
              </button>
            </form>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
