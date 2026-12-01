import { connectDB } from '@/lib/mongodb';
import Order from '@/models/Order';
import { requireAdmin } from '@/lib/auth';
import { ok, err, catchErr } from '@/lib/utils';

const ALLOWED_STATUSES = new Set([
  'whatsapp_initiated',
  'confirmed',
  'dispatched',
  'delivered',
  'cancelled',
  'Pending',
  'Paid',
  'Shipped',
  'Delivered',
  'Cancelled',
]);

export async function GET(_, { params }) {
  try {
    await requireAdmin();
    await connectDB();
    const { id } = await params;
    const order = await Order.findById(id).populate('user', 'name email');
    if (!order) return err('Order not found', 404);
    return ok(order);
  } catch (e) {
    return catchErr(e);
  }
}

async function updateOrderStatus(req, { params }) {
  try {
    await requireAdmin();
    await connectDB();
    const { status } = await req.json();
    if (!status || !ALLOWED_STATUSES.has(status)) {
      return err('Invalid order status', 400);
    }
    const { id } = await params;
    const order = await Order.findByIdAndUpdate(id, { status }, { new: true });
    if (!order) return err('Order not found', 404);
    return ok(order);
  } catch (e) {
    return catchErr(e);
  }
}

export async function PUT(req, ctx) {
  return updateOrderStatus(req, ctx);
}

export async function PATCH(req, ctx) {
  return updateOrderStatus(req, ctx);
}
