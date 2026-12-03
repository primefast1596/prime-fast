'use client';

import { useEffect, useState } from 'react';
import CustomerTable from '@/components/admin/CustomerTable';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { api, shapeCustomer } from '@/lib/apiClient';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/customers')
      .then((data) => setCustomers((data || []).map(shapeCustomer)))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div>
      <AdminPageHeader
        title="Customers"
        description="People who submitted their details while placing a WhatsApp order — name, phone, and city."
      />
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
      <CustomerTable customers={customers} />
    </div>
  );
}
