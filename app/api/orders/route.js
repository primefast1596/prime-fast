import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Order from '@/models/Order';
import { requireAdmin } from '@/lib/auth';
import { ok, err, catchErr } from '@/lib/utils';
import { useStaticData as isStaticDataMode } from '@/lib/dataMode';
// TODO: Uncomment if needed later — authenticated Razorpay checkout order creation
// import { requireAuth } from '@/lib/auth';
// import { placeCheckoutOrder, CheckoutError } from '@/lib/checkoutBill';

function cleanStr(val, max = 160) {
  return String(val || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function normalizePhone(val) {
  let digits = String(val || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

async function nextOrderNumber() {
  const latest = await Order.findOne({ orderNumber: /^PFEV-\d+$/ })
    .sort({ createdAt: -1 })
    .select('orderNumber')
    .lean();
  let seq = 1001;
  if (latest?.orderNumber) {
    const parsed = parseInt(latest.orderNumber.replace('PFEV-', ''), 10);
    if (!Number.isNaN(parsed) && parsed >= 1001) seq = parsed + 1;
  } else {
    const count = await Order.countDocuments();
    seq = 1001 + count;
  }
  while (await Order.exists({ orderNumber: `PFEV-${seq}` })) {
    seq += 1;
  }
  return `PFEV-${seq}`;
}

export async function GET() {
  try {
    await requireAdmin();
    if (isStaticDataMode()) return ok([]);
    await connectDB();
    const orders = await Order.find({}).sort({ createdAt: -1 });
    return ok(orders);
  } catch (e) {
    return catchErr(e);
  }
}

export async function POST(req) {
  try {
    const body = await req.json();

    const customerName = cleanStr(body?.customer?.name || body?.name, 100);
    const customerPhone = normalizePhone(body?.customer?.phone || body?.phone);
    const cityPincode = cleanStr(body?.customer?.cityPincode || body?.cityPincode, 120);

    if (customerName.length < 2) return err('Please enter your full name.', 400);
    if (!/^\d{10}$/.test(customerPhone)) return err('Please enter a valid 10-digit mobile number.', 400);
    if (cityPincode.length < 2) return err('Please enter your city or pincode.', 400);

    const rawItems = Array.isArray(body?.items) ? body.items : [];
    if (rawItems.length === 0) return err('At least one product is required.', 400);

    const items = rawItems.map((item) => {
      const qty = Math.max(1, Math.min(99, Number(item.qty) || 1));
      const price = Math.max(0, Number(item.price) || 0);
      const productId = cleanStr(item.productId || item.id, 64);
      return {
        ...(mongoose.Types.ObjectId.isValid(productId) ? { product: productId } : {}),
        productId,
        name: cleanStr(item.name, 200) || 'Product',
        variant: cleanStr(item.variant, 160),
        sku: cleanStr(item.sku, 80),
        slug: cleanStr(item.slug, 120),
        price,
        qty,
        image: cleanStr(item.image, 500),
      };
    });

    const computedTotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const totalAmount = Number(body?.totalAmount) > 0 ? Number(body.totalAmount) : computedTotal;
    const source = body?.source === 'cart' ? 'cart' : 'product_page';
    const utm = {
      utm_source: cleanStr(body?.utm?.utm_source, 100),
      utm_medium: cleanStr(body?.utm?.utm_medium, 100),
      utm_campaign: cleanStr(body?.utm?.utm_campaign, 120),
      fbclid: cleanStr(body?.utm?.fbclid, 200),
      gclid: cleanStr(body?.utm?.gclid, 200),
    };

    if (isStaticDataMode()) {
      const fallbackNumber = `PFEV-${String(Date.now()).slice(-4)}`;
      return ok(
        {
          _id: fallbackNumber,
          orderNumber: fallbackNumber,
          customer: { name: customerName, phone: customerPhone, cityPincode },
          items,
          total: totalAmount,
          source,
          utm,
          status: 'whatsapp_initiated',
          createdAt: new Date().toISOString(),
        },
        201,
      );
    }

    await connectDB();
    const orderNumber = await nextOrderNumber();
    const order = await Order.create({
      orderNumber,
      customer: {
        name: customerName,
        phone: customerPhone,
        cityPincode,
      },
      shipping: {
        name: customerName,
        phone: customerPhone,
        city: cityPincode,
      },
      items,
      source,
      utm,
      subtotal: computedTotal,
      total: totalAmount,
      status: 'whatsapp_initiated',
    });

    return ok(order, 201);
  } catch (e) {
    return catchErr(e);
  }
}

// TODO: Uncomment if needed later — legacy authenticated checkout POST handler
/*
export async function POST(req) {
  try {
    const user = await requireAuth();
    await connectDB();
    const body = await req.json();
    const order = await placeCheckoutOrder({
      userId: user.id,
      shipping: body.shipping,
      couponCode: body.couponCode,
    });
    return ok(order, 201);
  } catch (e) {
    if (e instanceof CheckoutError) return err(e.message, e.status);
    return catchErr(e);
  }
}
*/
