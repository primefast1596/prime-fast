import { connectDB } from '@/lib/mongodb';
import Order from '@/models/Order';
import { requireAdmin } from '@/lib/auth';
import { ok, catchErr } from '@/lib/utils';
import { useStaticData as isStaticDataMode } from '@/lib/dataMode';

function customerKey(order) {
  const phone = String(order.customer?.phone || order.shipping?.phone || '').replace(/\D/g, '');
  if (phone) return `phone:${phone}`;
  const name = String(order.customer?.name || order.shipping?.name || '')
    .trim()
    .toLowerCase();
  if (name) return `name:${name}`;
  return `order:${String(order._id)}`;
}

function pickCustomer(order) {
  const name = order.customer?.name || order.shipping?.name || 'Customer';
  const phone = order.customer?.phone || order.shipping?.phone || '';
  const cityPincode =
    order.customer?.cityPincode ||
    [order.shipping?.city, order.shipping?.pincode].filter(Boolean).join(', ') ||
    '';
  return { name, phone, cityPincode };
}

export async function GET() {
  try {
    await requireAdmin();
    if (isStaticDataMode()) return ok([]);
    await connectDB();

    const orders = await Order.find({})
      .select('orderNumber customer shipping total createdAt status')
      .sort({ createdAt: -1 })
      .lean();

    const byKey = new Map();

    for (const order of orders) {
      const key = customerKey(order);
      const info = pickCustomer(order);
      const existing = byKey.get(key);

      if (!existing) {
        byKey.set(key, {
          id: key,
          name: info.name,
          phone: info.phone,
          cityPincode: info.cityPincode,
          orderCount: 1,
          totalSpent: Number(order.total || 0),
          lastOrderAt: order.createdAt || null,
          lastOrderId: String(order._id),
          lastOrderNumber: order.orderNumber || `#${String(order._id).slice(-8)}`,
          lastStatus: order.status || '',
        });
        continue;
      }

      existing.orderCount += 1;
      existing.totalSpent += Number(order.total || 0);

      const orderTime = order.createdAt ? new Date(order.createdAt).getTime() : 0;
      const lastTime = existing.lastOrderAt ? new Date(existing.lastOrderAt).getTime() : 0;
      if (orderTime >= lastTime) {
        existing.name = info.name || existing.name;
        existing.phone = info.phone || existing.phone;
        existing.cityPincode = info.cityPincode || existing.cityPincode;
        existing.lastOrderAt = order.createdAt || existing.lastOrderAt;
        existing.lastOrderId = String(order._id);
        existing.lastOrderNumber = order.orderNumber || existing.lastOrderNumber;
        existing.lastStatus = order.status || existing.lastStatus;
      }
    }

    const customers = Array.from(byKey.values()).sort((a, b) => {
      const aTime = a.lastOrderAt ? new Date(a.lastOrderAt).getTime() : 0;
      const bTime = b.lastOrderAt ? new Date(b.lastOrderAt).getTime() : 0;
      return bTime - aTime;
    });

    return ok(customers);
  } catch (e) {
    return catchErr(e);
  }
}
