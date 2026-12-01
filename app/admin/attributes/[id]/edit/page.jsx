'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import AttributeForm from '@/components/admin/AttributeForm';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { api } from '@/lib/apiClient';

export default function EditAttribute() {
  const { id } = useParams();
  const [attribute, setAttribute] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/attributes/${id}`)
      .then((data) =>
        setAttribute({
          ...data,
          id: String(data._id || data.id),
          values: Array.isArray(data.values) ? data.values : [],
        }),
      )
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <p className="p-6 text-sm text-red-600">{error}</p>;
  if (!attribute) return <p className="p-6 text-sm text-neutral-500">Loading attribute…</p>;

  return (
    <div>
      <AdminPageHeader
        title="Edit attribute"
        description={`Update values for “${attribute.name}”.`}
      />
      <AttributeForm initial={attribute} />
    </div>
  );
}
