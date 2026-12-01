import crypto from 'node:crypto';
import dns from 'node:dns';
import { readFileSync } from 'node:fs';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import ImageKit from 'imagekit';
import {
  extractBatterySpecs,
  parseMoney,
  specsToAttributeOptions,
} from '../lib/batteryParse.js';
import { STORE_DEFAULTS } from '../lib/storeProfileInput.js';

dns.setServers(['8.8.8.8', '1.1.1.1']);

function loadEnv() {
  const raw = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function isPlaceholder(src) {
  const value = String(src || '').trim();
  return !value || value === '/logo.png' || value.endsWith('/logo.png');
}

function extFromContentType(contentType, url) {
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('png')) return '.png';
  if (ct.includes('webp')) return '.webp';
  if (ct.includes('gif')) return '.gif';
  if (ct.includes('svg')) return '.svg';
  if (ct.includes('jpeg') || ct.includes('jpg')) return '.jpg';
  const match = String(url || '').match(/\.(png|jpe?g|webp|gif)(\?|$)/i);
  if (match) return `.${match[1].toLowerCase().replace('jpeg', 'jpg')}`;
  return '.jpg';
}

function createImageKitUploader() {
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;

  if (!publicKey || !privateKey || !urlEndpoint) {
    throw new Error('ImageKit credentials missing in .env.local (IMAGEKIT_PUBLIC_KEY / PRIVATE_KEY / URL_ENDPOINT)');
  }

  const imagekit = new ImageKit({ publicKey, privateKey, urlEndpoint });
  const normalizedEndpoint = urlEndpoint.replace(/\/+$/, '');
  const urlCache = new Map();
  const existingByPath = new Map();
  const stats = { uploaded: 0, reused: 0, failed: 0 };

  async function preloadExisting(folder) {
    try {
      const files = await imagekit.listFiles({ path: folder, limit: 1000 });
      for (const file of files || []) {
        if (file?.name && file?.url) {
          existingByPath.set(`${folder}/${file.name}`, file.url);
        }
      }
    } catch {
      // Folder may not exist yet — safe to ignore.
    }
  }

  async function init() {
    await Promise.all([
      preloadExisting('/sudhaga/categories'),
      preloadExisting('/sudhaga/products'),
      preloadExisting('/sudhaga/banners'),
      preloadExisting('/sudhaga/testimonials'),
    ]);
  }

  async function uploadUrl(sourceUrl, folder, label = 'asset') {
    const cleanUrl = String(sourceUrl || '').trim();
    if (!cleanUrl || isPlaceholder(cleanUrl)) return cleanUrl;
    if (cleanUrl.startsWith(normalizedEndpoint)) return cleanUrl;

    const cacheKey = `${folder}::${cleanUrl}`;
    if (urlCache.has(cacheKey)) {
      return urlCache.get(cacheKey);
    }

    const hash = crypto.createHash('sha1').update(cleanUrl).digest('hex').slice(0, 10);
    const safeBase = (slugify(label) || 'img').slice(0, 40);

    // Check if any extension of this deterministic filename already exists in ImageKit
    for (const ext of ['.jpg', '.png', '.webp', '.gif']) {
      const candidateName = `${safeBase}-${hash}${ext}`;
      const existingUrl = existingByPath.get(`${folder}/${candidateName}`);
      if (existingUrl) {
        urlCache.set(cacheKey, existingUrl);
        stats.reused += 1;
        return existingUrl;
      }
    }

    try {
      const res = await fetch(cleanUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Accept: 'image/*,*/*;q=0.8',
        },
        redirect: 'follow',
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching ${cleanUrl}`);
      }

      const contentType = res.headers.get('content-type') || '';
      const ext = extFromContentType(contentType, cleanUrl);
      const fileName = `${safeBase}-${hash}${ext}`;
      const arrayBuffer = await res.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString('base64');

      const uploaded = await imagekit.upload({
        file: base64,
        fileName,
        folder,
        useUniqueFileName: false,
      });

      const finalUrl = uploaded.url;
      urlCache.set(cacheKey, finalUrl);
      existingByPath.set(`${folder}/${fileName}`, finalUrl);
      stats.uploaded += 1;
      console.log(`  [ImageKit] Uploaded ${folder}/${fileName}`);
      return finalUrl;
    } catch (error) {
      stats.failed += 1;
      console.warn(`  [ImageKit] Failed for ${cleanUrl}: ${error.message || error}`);
      urlCache.set(cacheKey, cleanUrl);
      return cleanUrl;
    }
  }

  return { init, uploadUrl, stats };
}

function loadBatteryCatalog() {
  const raw = JSON.parse(readFileSync(new URL('../data/batteries.json', import.meta.url), 'utf8'));
  const rows = Array.isArray(raw.categories)
    ? raw.categories
    : Array.isArray(raw.sampleObjects)
      ? raw.sampleObjects
      : [];

  const categories = rows.map((category, index) => {
    const name = String(category.name || `Category ${index + 1}`).trim();
    const slug = String(category.slug || slugify(name)).trim();
    const products = Array.isArray(category.products) ? category.products : [];
    const productImage = products.find((item) => item?.image)?.image || '';
    const image = category.image || productImage || '/logo.png';
    return {
      name,
      slug,
      blurb: name,
      image,
      imageFocus: 'center',
      imageFit: category.image || productImage ? 'cover' : 'contain',
      imageBg: '#F8FAFC',
      products,
    };
  });

  const products = [];
  let index = 0;
  for (const category of categories) {
    for (const item of category.products) {
      const name = String(item.name || 'EV Part').trim();
      const sku = String(item.sku || `sku-${index + 1}`).trim();
      const price = parseMoney(item.price);
      const sale = index % 3 === 0 && price > 0;
      const originalPrice = sale ? Math.round(price * 1.18) : price;
      const specs = extractBatterySpecs(name);
      const options = specsToAttributeOptions(specs);
      const bits = [specs.voltage, specs.currentA, specs.capacityAh, specs.batteryType, specs.brand]
        .filter(Boolean)
        .join(' · ');
      products.push({
        name,
        sku,
        slug: slugify(name) || slugify(sku) || `product-${index + 1}`,
        price,
        originalPrice,
        image: item.image || category.image || '/logo.png',
        category: category.slug,
        stock: 25,
        rating: 4.6,
        featured: index < 8,
        bestSeller: index >= 4 && index < 16,
        description: bits ? `${name}. Specs: ${bits}.` : `${name}.`,
        attributes: options.length ? [{ sku, price, options }] : [],
      });
      index += 1;
    }
  }

  return {
    categories: categories.map(({ products: _p, ...rest }) => rest),
    products,
    orders: [
      { id: 'ORD-1001', date: '2024-07-15', total: 2396, status: 'Delivered', items: 2 },
      { id: 'ORD-1002', date: '2024-07-20', total: 1198, status: 'Shipped', items: 1 },
      { id: 'ORD-1003', date: '2024-07-25', total: 948, status: 'Pending', items: 1 },
    ],
    users: [
      { id: '1', name: 'Rahul Sharma', email: 'rahul@example.com', role: 'user', joined: '2024-01-10' },
      { id: '2', name: 'Priya Patel', email: 'priya@example.com', role: 'user', joined: '2024-02-15' },
      {
        id: '3',
        name: 'Prime Fast EV Admin',
        email: 'infoprimefast@gmail.com',
        role: 'admin',
        password: ADMIN_PASSWORD,
        joined: '2024-01-01',
      },
    ],
  };
}

function loadUiContent() {
  return JSON.parse(readFileSync(new URL('../data/ui-content.json', import.meta.url), 'utf8'));
}

const POLICIES_SEED = [
  {
    title: 'Shipping',
    slug: 'shipping',
    summary: 'How Prime Fast EV ships orders in India, and what happens if a parcel cannot be delivered.',
    body: [
      'Orders are packed after payment is confirmed. Delivery time depends on the address you enter at checkout. Prime Fast EV ships within India.',
      'If a delivery attempt fails, we use the phone number on the order to reach you. If the parcel comes back to us, email the address on the contact page with your order number. We will arrange another delivery, or refund the items that were not delivered.',
      'The delivery charge is calculated at checkout and shown before you pay. That is the amount that applies to the order.',
    ].join('\n\n'),
    published: true,
    system: true,
    sort: 1,
  },
  {
    title: 'Returns and refunds',
    slug: 'returns',
    summary: 'How to ask for a return, what cannot be returned, and how refunds are paid.',
    body: [
      'You can ask for a return within 7 days of delivery. Email the support address on the contact page with your order number and the reason.',
      'The item should be unused, with tags attached, and in its original packing. Personal-care items, and anything worn, washed, or damaged after delivery, are not returnable.',
      'Approved refunds go back to the original payment method. If an order is cancelled after payment, the refund is started once the cancellation is confirmed and typically completes within 3–5 business days, depending on the bank or Razorpay.',
      'The website does not offer a direct exchange. If you need a different size or colour, return the original item when it is eligible and place a new order.',
    ].join('\n\n'),
    published: true,
    system: true,
    sort: 2,
  },
  {
    title: 'Privacy policy',
    slug: 'privacy',
    summary: 'What personal details Prime Fast EV collects, why, and how to ask for a correction or deletion.',
    body: [
      'Prime Fast EV collects the details needed to take an order and to reply to you: your name, email, phone number, shipping address, and the items you buy. If you create an account, we store those details so you can sign in and see past orders. If you sign in with Google, we receive the name, email, and profile photo Google shares with us.',
      'Checkout uses this information to deliver the parcel and to send order updates. Payments are handled by Razorpay. Prime Fast EV does not store your card number or UPI PIN. Razorpay receives the payment details under its own terms.',
      'We use this information to process orders, prevent fraud, answer support requests, and keep records we need for tax. We do not sell your personal information.',
      'You can ask us to correct or delete the personal information we hold, except where we must keep an order record for tax or a dispute. Write to the email on the contact page. A complaint about personal data can go to the grievance officer listed there.',
      'This store handles personal data under the Information Technology Act, 2000, the rules on sensitive personal data, and the Digital Personal Data Protection Act, 2023, to the extent they apply.',
    ].join('\n\n'),
    published: true,
    system: true,
    sort: 3,
  },
  {
    title: 'Terms and conditions',
    slug: 'terms',
    summary: 'The rules for browsing Prime Fast EV and placing an order, including price, payment, and liability.',
    body: [
      'These terms apply when you browse Prime Fast EV or place an order. The seller name, address, phone, email, and grievance officer are on the contact page.',
      'Prices are in Indian rupees. The total on the checkout page, including delivery and tax, is the amount you agree to pay. An order is accepted when payment succeeds and you see an order confirmation.',
      'You agree to give a delivery address and phone number we can use. We may cancel an order if payment fails, the item is out of stock, or the address cannot be delivered. If we cancel after payment, the amount is refunded to the original payment method.',
      'The goods remain our responsibility until delivery. After delivery, the returns page explains what can be sent back.',
      'Use of the website is for genuine shopping. You may not misuse accounts, coupons, or checkout.',
      'To the extent the law allows, Prime Fast EV’s liability for an order is limited to the amount you paid for that order. These terms do not remove rights you have under Indian consumer law.',
      'The shipping, returns, and privacy pages are part of these terms. Questions can go to the contact page.',
    ].join('\n\n'),
    published: true,
    system: true,
    sort: 4,
  },
];

const FOOTER_LINKS_SEED = [
  { section: 'help', label: 'Contact', url: '/contact', published: true, sort: 10 },
  { section: 'help', label: 'Shipping', url: '/shipping', published: true, sort: 20 },
  { section: 'help', label: 'Returns', url: '/returns', published: true, sort: 30 },
  { section: 'help', label: 'Privacy', url: '/privacy', published: true, sort: 40 },
  { section: 'help', label: 'Terms', url: '/terms', published: true, sort: 50 },
  { section: 'help', label: 'About', url: '/about', published: true, sort: 60 },
  { section: 'help', label: 'Blog', url: '/blog', published: true, sort: 70 },
  { section: 'follow', label: 'Instagram', url: '', published: true, sort: 10 },
  { section: 'follow', label: 'Twitter', url: '', published: true, sort: 20 },
  { section: 'follow', label: 'Facebook', url: '', published: true, sort: 30 },
];

const categorySchema = new mongoose.Schema(
  {
    name: String,
    slug: { type: String, unique: true },
    blurb: String,
    image: String,
    imageFocus: String,
    imageFit: String,
    imageBg: String,
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name: String,
    slug: { type: String, unique: true },
    description: String,
    price: Number,
    originalPrice: Number,
    image: String,
    images: [String],
    sku: String,
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    stock: Number,
    rating: Number,
    numReviews: Number,
    featured: Boolean,
    bestSeller: Boolean,
    attributes: [
      {
        sku: String,
        price: Number,
        options: [
          {
            name: String,
            slug: String,
            value: String,
          },
        ],
      },
    ],
  },
  { timestamps: true }
);

const bannerSchema = new mongoose.Schema(
  {
    placement: { type: String, enum: ['hero', 'promo', 'deal-side', 'deal-center'], required: true },
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    badge: { type: String, default: '' },
    href: { type: String, default: '/products' },
    cta: { type: String, default: '' },
    code: { type: String, default: '' },
    image: { type: String, default: '' },
    hoverImage: { type: String, default: '' },
    imageAlt: { type: String, default: '' },
    accent: { type: Boolean, default: false },
    endsAt: { type: Date, default: null },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const testimonialSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    role: { type: String, default: '' },
    location: { type: String, default: '' },
    avatar: { type: String, default: '' },
    rating: { type: Number, default: 5, min: 1, max: 5 },
    text: { type: String, required: true },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const articleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    excerpt: { type: String, default: '' },
    body: { type: String, required: true },
    image: { type: String, default: '' },
    imageAlt: { type: String, default: '' },
    seoTitle: String,
    metaDescription: String,
    focusKeyword: String,
    links: [{ label: String, href: String }],
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const policySchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    summary: { type: String, default: '' },
    body: { type: String, required: true },
    published: { type: Boolean, default: true },
    system: { type: Boolean, default: false },
    sort: { type: Number, default: 100 },
  },
  { timestamps: true }
);

const footerLinkSchema = new mongoose.Schema(
  {
    section: { type: String, enum: ['help', 'follow'], required: true },
    label: { type: String, required: true },
    url: { type: String, default: '' },
    published: { type: Boolean, default: true },
    sort: { type: Number, default: 100 },
  },
  { timestamps: true }
);

const storeProfileSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'store' },
    legalName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: '' },
    addressLine1: { type: String, default: '' },
    addressLine2: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    country: { type: String, default: 'India' },
    grievanceName: { type: String, default: '' },
    grievanceDesignation: { type: String, default: 'Grievance Officer' },
    grievanceEmail: { type: String, default: '' },
    grievancePhone: { type: String, default: '' },
    contactIntro: { type: String, default: '' },
  },
  { timestamps: true }
);

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, default: '' },
    type: { type: String, enum: ['percent', 'flat'], required: true },
    value: { type: Number, required: true, min: 0 },
    minSubtotal: { type: Number, default: 0, min: 0 },
    maxUses: { type: Number, default: null },
    usedCount: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
    oncePerUser: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true, lowercase: true },
    password: String,
    role: String,
    phone: String,
    address: {
      line1: String,
      city: String,
      state: String,
      pincode: String,
    },
  },
  { timestamps: true }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        price: Number,
        qty: Number,
        image: String,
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
    total: Number,
    status: String,
    paymentId: String,
  },
  { timestamps: true }
);

const SEED_PASSWORD = 'PrimeFast@123';
const ADMIN_PASSWORD = process.env.ADMIN_SEED_PASSWORD || 'Vikas@1596';

async function main() {
  loadEnv();
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI missing in .env.local');

  console.log('1. Connecting to ImageKit...');
  const uploader = createImageKitUploader();
  await uploader.init();

  console.log('2. Connecting to MongoDB...');
  await mongoose.connect(uri);

  const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);
  const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
  const Banner = mongoose.models.Banner || mongoose.model('Banner', bannerSchema);
  const Testimonial = mongoose.models.Testimonial || mongoose.model('Testimonial', testimonialSchema);
  const Article = mongoose.models.Article || mongoose.model('Article', articleSchema);
  const Policy = mongoose.models.Policy || mongoose.model('Policy', policySchema);
  const FooterLink = mongoose.models.FooterLink || mongoose.model('FooterLink', footerLinkSchema);
  const StoreProfile = mongoose.models.StoreProfile || mongoose.model('StoreProfile', storeProfileSchema);
  const Coupon = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);
  const User = mongoose.models.User || mongoose.model('User', userSchema);
  const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);

  const { products, categories, orders, users } = loadBatteryCatalog();
  const uiContent = loadUiContent();

  console.log('3. Uploading category & product images to ImageKit and seeding catalog...');
  await Promise.all([Category.deleteMany({}), Product.deleteMany({})]);

  const categoryIds = new Map();
  const categoryImageBySlug = new Map();

  for (const category of categories) {
    const ikImage = await uploader.uploadUrl(category.image, '/sudhaga/categories', category.slug);
    const saved = await Category.create({
      name: category.name,
      slug: category.slug,
      blurb: category.blurb,
      image: ikImage,
      imageFocus: category.imageFocus || 'center',
      imageFit: category.imageFit || 'cover',
      imageBg: category.imageBg || '#F8FAFC',
    });
    categoryIds.set(category.slug, saved._id);
    if (!isPlaceholder(ikImage)) {
      categoryImageBySlug.set(category.slug, ikImage);
    }
  }

  const productDocs = [];
  for (const product of products) {
    const categoryId = categoryIds.get(product.category);
    if (!categoryId) throw new Error(`Unknown category ${product.category} for ${product.name}`);
    const ikImage = await uploader.uploadUrl(product.image, '/sudhaga/products', product.sku || product.slug);
    const saved = await Product.create({
      name: product.name,
      slug: product.slug || slugify(product.name),
      description: product.description,
      price: product.price,
      originalPrice: product.originalPrice,
      image: ikImage,
      images: ikImage ? [ikImage] : [],
      sku: product.sku,
      category: categoryId,
      stock: product.stock,
      rating: product.rating,
      numReviews: 0,
      featured: Boolean(product.featured),
      bestSeller: Boolean(product.bestSeller),
      attributes: product.attributes || [],
    });
    productDocs.push(saved);
    if (!categoryImageBySlug.has(product.category) && !isPlaceholder(ikImage)) {
      categoryImageBySlug.set(product.category, ikImage);
    }
  }

  console.log('4. Uploading banner & testimonial images to ImageKit and seeding home content...');
  await Promise.all([Banner.deleteMany({}), Testimonial.deleteMany({})]);

  const firstProductImage = productDocs.find((p) => !isPlaceholder(p.image))?.image || '';

  const rawBanners = [
    ...(uiContent.hero || []),
    ...(uiContent.promo ? [uiContent.promo] : []),
    ...(uiContent.deal?.sides || []),
    ...(uiContent.deal?.center ? [uiContent.deal.center] : []),
  ];

  for (const banner of rawBanners) {
    let image = banner.image || '';
    if (isPlaceholder(image) && banner.placement !== 'deal-center') {
      const match = String(banner.href || '').match(/\/categories\/([^/?#]+)/);
      const slug = match ? decodeURIComponent(match[1]) : '';
      image = (slug && categoryImageBySlug.get(slug)) || firstProductImage || image;
    } else if (image) {
      image = await uploader.uploadUrl(image, '/sudhaga/banners', `${banner.placement}-${banner.title}`);
    }

    const hoverImage = banner.hoverImage
      ? await uploader.uploadUrl(banner.hoverImage, '/sudhaga/banners', `${banner.placement}-${banner.title}-hover`)
      : '';

    await Banner.create({
      placement: banner.placement,
      title: banner.title || '',
      subtitle: banner.subtitle || '',
      badge: banner.badge || '',
      href: banner.href || '/products',
      cta: banner.cta || '',
      code: banner.code || '',
      image,
      hoverImage,
      imageAlt: banner.imageAlt || banner.title || '',
      accent: Boolean(banner.accent),
      endsAt: banner.placement === 'promo' ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) : banner.endsAt || null,
      order: banner.order || 0,
      active: banner.active !== false,
    });
  }

  for (const [idx, review] of (uiContent.testimonials || []).entries()) {
    const ikAvatar = await uploader.uploadUrl(review.avatar, '/sudhaga/testimonials', review.name);
    await Testimonial.create({
      name: review.name,
      role: review.role || '',
      location: review.location || '',
      avatar: ikAvatar,
      rating: review.rating || 5,
      text: review.text,
      order: review.order ?? idx + 1,
      active: review.active !== false,
    });
  }

  console.log('5. Seeding articles, policies, footer links, store profile & coupons...');
  await Article.deleteMany({});
  for (const article of uiContent.articles || []) {
    const ikImage = article.image
      ? await uploader.uploadUrl(article.image, '/sudhaga/banners', article.slug)
      : '';
    await Article.create({
      title: article.title,
      slug: article.slug,
      excerpt: article.excerpt || '',
      body: article.body || '',
      image: ikImage,
      imageAlt: article.imageAlt || article.title,
      seoTitle: article.seoTitle || '',
      metaDescription: article.metaDescription || '',
      focusKeyword: article.focusKeyword || '',
      links: article.links || [],
      published: article.published !== false,
    });
  }

  for (const policy of POLICIES_SEED) {
    await Policy.updateOne({ slug: policy.slug }, { $setOnInsert: policy }, { upsert: true });
  }

  for (const link of FOOTER_LINKS_SEED) {
    await FooterLink.updateOne(
      { section: link.section, label: link.label },
      { $setOnInsert: link },
      { upsert: true }
    );
  }

  await StoreProfile.updateOne({ key: 'store' }, { $setOnInsert: STORE_DEFAULTS }, { upsert: true });

  await Coupon.updateOne(
    { code: 'EVFAST' },
    {
      $setOnInsert: {
        code: 'EVFAST',
        description: '10% off on EV chargers & battery spares',
        type: 'percent',
        value: 10,
        minSubtotal: 500,
        active: true,
        oncePerUser: false,
      },
    },
    { upsert: true }
  );

  console.log('6. Seeding users & sample orders...');
  await User.deleteOne({ email: 'admin@example.com' });
  const defaultPassword = await bcrypt.hash(SEED_PASSWORD, 10);
  const adminPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const userIds = new Map();
  for (const user of users) {
    const hashedPassword = user.role === 'admin' ? adminPassword : defaultPassword;
    const saved = await User.findOneAndUpdate(
      { email: user.email.toLowerCase() },
      {
        name: user.name,
        email: user.email.toLowerCase(),
        password: hashedPassword,
        role: user.role === 'admin' ? 'admin' : 'user',
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    userIds.set(user.email.toLowerCase(), saved);
  }

  const buyer = userIds.get('rahul@example.com') || userIds.values().next().value;
  await Order.deleteMany({ paymentId: /^seed-/ });

  for (const order of orders) {
    const count = Number(order.items) || 1;
    const picks = productDocs.slice(0, count);
    const items = picks.map((product) => ({
      product: product._id,
      name: product.name,
      price: product.price,
      qty: 1,
      image: product.image,
    }));
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0) || order.total;

    await Order.create({
      user: buyer._id,
      items,
      shipping: {
        name: buyer.name,
        email: buyer.email,
        phone: '9876543210',
        address: '12 MG Road',
        city: 'Jaipur',
        state: 'Rajasthan',
        pincode: '302001',
      },
      total,
      status: order.status,
      paymentId: `seed-${order.id}`,
      createdAt: new Date(order.date),
    });
  }

  const summary = {
    database: mongoose.connection.name,
    imagekit: uploader.stats,
    counts: {
      categories: await Category.countDocuments(),
      products: await Product.countDocuments(),
      banners: await Banner.countDocuments(),
      testimonials: await Testimonial.countDocuments(),
      articles: await Article.countDocuments(),
      policies: await Policy.countDocuments(),
      footerLinks: await FooterLink.countDocuments(),
      storeProfiles: await StoreProfile.countDocuments(),
      coupons: await Coupon.countDocuments(),
      users: await User.countDocuments(),
      orders: await Order.countDocuments({ paymentId: /^seed-/ }),
    },
    sampleProductImage: productDocs[0]?.image || '',
  };

  console.log('\nSeed complete!');
  console.log(JSON.stringify(summary, null, 2));

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error.message || error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
