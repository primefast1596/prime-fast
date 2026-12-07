'use client';

import { useRef, useState } from 'react';
import { FileDown, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/apiClient';
import { notifyError } from '@/lib/adminNotify';

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-medium text-neutral-950 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50';

export default function ProductBulkUpload({ onDone, onReport }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  async function downloadTemplate() {
    try {
      const res = await fetch('/api/products/bulk', { credentials: 'include' });
      const json = await res.clone().json().catch(() => null);
      if (!res.ok) {
        notifyError(json?.message || 'Could not download the Excel template');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'sudhaga-products.xlsx';
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      notifyError(error.message);
    }
  }

  async function onFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const report = await api('/api/products/bulk', { method: 'POST', body });
      onReport?.(report);
      const summary = `${report.created} added, ${report.updated} updated`;
      if (report.errors?.length) toast.success(summary);
      else toast.success(`${summary}${report.categoriesCreated ? `, ${report.categoriesCreated} categories created` : ''}`);
      onDone?.();
    } catch (error) {
      notifyError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={downloadTemplate} className={buttonClass}>
        <FileDown className="h-4 w-4" />
        Excel template
      </button>
      <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className={buttonClass}>
        <Upload className="h-4 w-4" />
        {busy ? 'Uploading…' : 'Bulk upload'}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="hidden"
        onChange={onFile}
      />
    </>
  );
}
