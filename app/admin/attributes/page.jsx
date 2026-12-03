'use client';

import { useEffect, useState } from 'react';
import AttributeTable from '@/components/admin/AttributeTable';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { api } from '@/lib/apiClient';
import { notifyDeleted, notifyError } from '@/lib/adminNotify';

function shapeAttribute(attr) {
  return {
    ...attr,
    id: String(attr._id || attr.id),
    values: Array.isArray(attr.values) ? attr.values : [],
  };
}

export default function AdminAttributes() {
  const [attributes, setAttributes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    api('/api/attributes')
      .then((data) => {
        setError('');
        setAttributes((data || []).map(shapeAttribute));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(id) {
    if (!window.confirm('Delete this attribute?')) return;
    setError('');
    try {
      await api(`/api/attributes/${id}`, { method: 'DELETE' });
      notifyDeleted('Attribute');
      load();
    } catch (err) {
      notifyError(err.message);
      setError(err.message);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Attributes"
        description="Voltage, capacity, warranty, brand, and other options used on products and filters."
        action={{ href: '/admin/attributes/create', label: '+ Add attribute' }}
      />
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
      {loading ? (
        <p className="text-sm text-neutral-500">Loading attributes…</p>
      ) : (
        <AttributeTable attributes={attributes} onDelete={handleDelete} />
      )}
    </div>
  );
}
