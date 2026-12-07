'use client';

import { useState } from 'react';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import Button from '../ui/Button';
import AdminFormSection from './AdminFormSection';
import { api } from '@/lib/apiClient';
import { notifyError, notifySaved } from '@/lib/adminNotify';

function ThemeColorField({ label, name, value, onChange, hint }) {
  const picker = /^#[0-9A-Fa-f]{6}$/.test(value) ? value : '#AE9367';

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-neutral-800">{label}</span>
      <div className="flex items-center gap-3">
        <input
          type="color"
          aria-label={label}
          value={picker}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-neutral-200 bg-white p-1"
        />
        <input
          name={name}
          value={value}
          spellCheck={false}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 font-mono text-sm uppercase text-neutral-900 outline-none transition focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
        />
      </div>
      {hint ? <p className="mt-1.5 text-xs text-neutral-500">{hint}</p> : null}
    </div>
  );
}

export default function StoreProfileForm({ initial }) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [themePrimary, setThemePrimary] = useState(initial.themePrimary || '#AE9367');
  const [themeSecondary, setThemeSecondary] = useState(initial.themeSecondary || '#FFFFFF');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      await api('/api/store-profile', { method: 'PUT', body: JSON.stringify(payload) });
      notifySaved(true, 'Settings');
    } catch (err) {
      notifyError(err.message);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mb-8 space-y-5">
      <AdminFormSection
        title="Theme colours"
        description="These two colours drive the whole storefront. Primary is the accent. Secondary is the background and the text on accent blocks."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <ThemeColorField
            label="Primary colour"
            name="themePrimary"
            value={themePrimary}
            onChange={setThemePrimary}
            hint="Buttons, labels, banners, and highlights."
          />
          <ThemeColorField
            label="Secondary colour"
            name="themeSecondary"
            value={themeSecondary}
            onChange={setThemeSecondary}
            hint="Page background and text that sits on the primary colour."
          />
        </div>
        <div className="overflow-hidden rounded-xl border border-neutral-200">
          <div
            className="flex items-center justify-between gap-4 px-4 py-5"
            style={{ background: themePrimary, color: themeSecondary }}
          >
            <span className="text-sm font-semibold">Primary</span>
            <span
              className="rounded-full px-3 py-1 text-xs font-semibold"
              style={{ background: themeSecondary, color: themePrimary }}
            >
              Secondary
            </span>
          </div>
        </div>
      </AdminFormSection>

      <AdminFormSection
        title="WhatsApp orders"
        description="Receiving WhatsApp number for all storefront orders. Enter country code + 10-digit number (digits only, e.g. 919876543210)."
      >
        <Input
          label="WhatsApp order number"
          name="whatsappNumber"
          type="tel"
          inputMode="numeric"
          defaultValue={initial.whatsappNumber}
          placeholder="9198XXXXXXXX"
          hint="Digits only with country code (no + or spaces). Falls back to NEXT_PUBLIC_WHATSAPP_NUMBER if blank."
        />
      </AdminFormSection>

      <AdminFormSection
        title="Seller contact"
        description="Shown on the contact page. Gateways and Google Merchant Center expect a legal name, a full address, a phone or email, and a grievance officer."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Seller name" name="legalName" defaultValue={initial.legalName} required />
          <Input label="Support email" name="email" type="email" defaultValue={initial.email} required />
          <Input label="Phone" name="phone" type="tel" defaultValue={initial.phone} placeholder="98xxxxxxxx" />
          <Input label="Country" name="country" defaultValue={initial.country || 'India'} />
        </div>
        <Input label="Address line 1" name="addressLine1" defaultValue={initial.addressLine1} />
        <Input label="Address line 2" name="addressLine2" defaultValue={initial.addressLine2} />
        <div className="grid gap-4 md:grid-cols-3">
          <Input label="City" name="city" defaultValue={initial.city} />
          <Input label="State" name="state" defaultValue={initial.state} />
          <Input label="PIN code" name="pincode" defaultValue={initial.pincode} inputMode="numeric" />
        </div>
        <Textarea
          label="Contact page intro"
          name="contactIntro"
          defaultValue={initial.contactIntro}
          rows={3}
        />
      </AdminFormSection>

      <AdminFormSection
        title="Grievance officer"
        description="Required on an Indian e-commerce contact page. Use a person who will actually receive complaints."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Name" name="grievanceName" defaultValue={initial.grievanceName} />
          <Input
            label="Designation"
            name="grievanceDesignation"
            defaultValue={initial.grievanceDesignation || 'Grievance Officer'}
          />
          <Input label="Email" name="grievanceEmail" type="email" defaultValue={initial.grievanceEmail} />
          <Input label="Phone" name="grievancePhone" type="tel" defaultValue={initial.grievancePhone} />
        </div>
      </AdminFormSection>

      <div className="flex flex-wrap items-center gap-3">
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save settings'}
        </Button>
      </div>
    </form>
  );
}
