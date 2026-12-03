'use client';

import { useEffect, useState } from 'react';
import OrderTable from '@/components/admin/OrderTable';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { api, shapeOrder } from '@/lib/apiClient';
import { notifyError, notifySaved } from '@/lib/adminNotify';

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/orders')
      .then((data) => setOrders((data || []).map(shapeOrder)))
      .catch((err) => setError(err.message));
  }, []);

  async function handleStatusChange(id, status) {
    setError('');
    try {
      const updated = await api(`/api/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const shaped = shapeOrder(updated);
      setOrders((prev) => prev.map((o) => (o.id === id ? shaped : o)));
      notifySaved(true, 'Order status');
    } catch (err) {
      notifyError(err.message);
      setError(err.message);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        description="Track WhatsApp order leads, follow up on WhatsApp, and update fulfillment status."
      />
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
      <OrderTable orders={orders} onStatusChange={handleStatusChange} />
    </div>
  );
}
