import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, sparse: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    customer: {
      name: { type: String, default: '' },
      phone: { type: String, default: '' },
      cityPincode: { type: String, default: '' },
    },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: false },
        productId: String,
        name: String,
        variant: String,
        sku: String,
        slug: String,
        price: Number,
        qty: Number,
        image: String,
        options: [
          {
            name: String,
            slug: String,
            value: String,
          },
        ],
      },
    ],
    shipping: {
      name: String,
      phone: String,
      email: String,
      address: String,
      city: String,
      state: String,
      pincode: String,
    },
    source: {
      type: String,
      enum: ['product_page', 'cart', 'checkout'],
      default: 'product_page',
    },
    utm: {
      utm_source: { type: String, default: '' },
      utm_medium: { type: String, default: '' },
      utm_campaign: { type: String, default: '' },
      fbclid: { type: String, default: '' },
      gclid: { type: String, default: '' },
    },
    subtotal: Number,
    discount: { type: Number, default: 0 },
    shippingFee: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    total: { type: Number, required: true },
    coupon: {
      code: String,
      type: String,
      value: Number,
    },
    couponUsed: { type: Boolean, default: false },
    status: {
      type: String,
      enum: [
        'whatsapp_initiated',
        'confirmed',
        'dispatched',
        'delivered',
        'cancelled',
        // Legacy statuses kept for existing records
        'Pending',
        'Paid',
        'Shipped',
        'Delivered',
        'Cancelled',
      ],
      default: 'whatsapp_initiated',
    },
    paymentId: String,
    razorpayOrderId: String,
  },
  { timestamps: true }
);

if (mongoose.models.Order) {
  mongoose.deleteModel('Order');
}

export default mongoose.model('Order', OrderSchema);
