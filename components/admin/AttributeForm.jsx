'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import AdminFormSection from './AdminFormSection';
import { Plus, X } from 'lucide-react';
import { api } from '@/lib/apiClient';
import { notifyError, notifySaved } from '@/lib/adminNotify';

function toSlug(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export default function AttributeForm({ initial = {} }) {
  const router = useRouter();
  const [name, setName] = useState(initial.name || '');
  const [slug, setSlug] = useState(initial.slug || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [type, setType] = useState(initial.type || 'select');
  const [values, setValues] = useState((initial.values || []).filter(Boolean));
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const addValue = () => {
    const trimmed = draft.trim();
    if (!trimmed || values.includes(trimmed)) return;
    setValues((prev) => [...prev, trimmed]);
    setDraft('');
  };

  const removeValue = (value) => {
    setValues((prev) => prev.filter((v) => v !== value));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    const payload = {
      name: name.trim(),
      slug: (slug || toSlug(name)).trim(),
      type,
      values: values.filter(Boolean),
    };
    try {
      const isUpdate = Boolean(initial.id);
      if (isUpdate) {
        await api(`/api/attributes/${initial.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await api('/api/attributes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      notifySaved(isUpdate, 'Attribute');
      router.push('/admin/attributes');
      router.refresh();
    } catch (err) {
      notifyError(err.message);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <AdminFormSection
        title="Attribute details"
        description="Define a filter or variant option group used across products (e.g. Voltage, Capacity, Warranty)."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Name"
            name="name"
            value={name}
            onChange={(e) => {
              const nextName = e.target.value;
              setName(nextName);
              if (!slugTouched) setSlug(toSlug(nextName));
            }}
            placeholder="Voltage"
            required
          />
          <Input
            label="Slug"
            name="slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            placeholder="voltage"
            hint="Used in URLs and APIs"
            required
          />
        </div>
        <Select
          label="Type"
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value)}
          options={[
            { value: 'select', label: 'Select (multi-value)' },
            { value: 'color', label: 'Color swatch' },
            { value: 'text', label: 'Text' },
          ]}
        />
      </AdminFormSection>

      <AdminFormSection
        title="Values"
        description="Add the options customers can choose from."
      >
        <div className="flex gap-2">
          <Input
            label="Add value"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. 60V or 2 Year"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addValue();
              }
            }}
          />
          <div className="flex items-end">
            <Button type="button" variant="outline" onClick={addValue}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
        </div>

        {values.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-8 text-center text-sm text-neutral-500">
            No values yet — add at least one option.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {values.map((value) => (
              <span
                key={value}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-sm text-neutral-800"
              >
                {value}
                <button
                  type="button"
                  onClick={() => removeValue(value)}
                  className="rounded p-0.5 text-neutral-400 transition hover:bg-white hover:text-neutral-900"
                  aria-label={`Remove ${value}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </AdminFormSection>

      <div className="flex flex-wrap items-center gap-3 border-t border-black/6 pt-5">
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save attribute'}
        </Button>
        <Link href="/admin/attributes">
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </Link>
      </div>
    </form>
  );
}
