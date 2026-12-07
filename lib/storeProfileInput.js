function fail(message) {
  const error = new Error(message);
  error.status = 400;
  throw error;
}

function clean(value, max = 200) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function emailOk(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export const STORE_DEFAULTS = {
  key: 'store',
  legalName: 'Prime Fast EV',
  email: 'infoprimefast@gmail.com',
  phone: '',
  whatsappNumber: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
  grievanceName: '',
  grievanceDesignation: 'Grievance Officer',
  grievanceEmail: '',
  grievancePhone: '',
  contactIntro:
    'Write to us about an order, a product, shipping, or a return. Include your order number if you already placed an order. We reply by email.',
  themePrimary: '#AE9367',
  themeSecondary: '#FFFFFF',
};

export function normalizeThemeColor(value, label) {
  const raw = String(value || '').trim();
  const match = raw.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!match) fail(`${label} must be a hex colour like #AE9367`);
  const hex = match[1].length === 3 ? match[1].split('').map((part) => part + part).join('') : match[1];
  return `#${hex.toUpperCase()}`;
}

export function normalizeWhatsappNumber(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 15);
}

export function resolveWhatsappNumber(value) {
  const fromDb = normalizeWhatsappNumber(value);
  if (fromDb) return fromDb;
  return normalizeWhatsappNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '');
}

export function readStoreProfile(body = {}) {
  const legalName = clean(body.legalName, 120);
  const email = clean(body.email, 160).toLowerCase();
  if (legalName.length < 2) fail('Seller name is required');
  if (!emailOk(email)) fail('A valid support email is required');

  const whatsappNumber = normalizeWhatsappNumber(body.whatsappNumber);
  if (whatsappNumber && (whatsappNumber.length < 10 || whatsappNumber.length > 15)) {
    fail('WhatsApp number must be 10–15 digits including country code (e.g. 919876543210)');
  }

  const grievanceEmail = clean(body.grievanceEmail, 160).toLowerCase();
  if (grievanceEmail && !emailOk(grievanceEmail)) fail('Grievance email is not valid');

  const pincode = clean(body.pincode, 10);
  if (pincode && !/^\d{6}$/.test(pincode)) fail('PIN code must be 6 digits');

  const contactIntro = clean(body.contactIntro, 600);

  return {
    legalName,
    email,
    phone: clean(body.phone, 20),
    whatsappNumber,
    addressLine1: clean(body.addressLine1, 200),
    addressLine2: clean(body.addressLine2, 200),
    city: clean(body.city, 80),
    state: clean(body.state, 80),
    pincode,
    country: clean(body.country, 80) || 'India',
    grievanceName: clean(body.grievanceName, 120),
    grievanceDesignation: clean(body.grievanceDesignation, 80) || 'Grievance Officer',
    grievanceEmail,
    grievancePhone: clean(body.grievancePhone, 20),
    contactIntro,
    themePrimary: normalizeThemeColor(body.themePrimary, 'Primary colour'),
    themeSecondary: normalizeThemeColor(body.themeSecondary, 'Secondary colour'),
  };
}

export function addressLines(profile) {
  const street = [profile.addressLine1, profile.addressLine2].filter(Boolean).join(', ');
  const city = [profile.city, profile.state].filter(Boolean).join(', ');
  if (!street && !city && !profile.pincode) return [];
  return [street, city, [profile.pincode, profile.country].filter(Boolean).join(' ')].filter(Boolean);
}

export function shapeStoreProfile(doc = {}) {
  const intro = String(doc.contactIntro || '').trim();
  return {
    legalName: doc.legalName || STORE_DEFAULTS.legalName,
    email: doc.email || STORE_DEFAULTS.email,
    phone: doc.phone || '',
    whatsappNumber: resolveWhatsappNumber(doc.whatsappNumber),
    addressLine1: doc.addressLine1 || '',
    addressLine2: doc.addressLine2 || '',
    city: doc.city || '',
    state: doc.state || '',
    pincode: doc.pincode || '',
    country: doc.country || 'India',
    grievanceName: doc.grievanceName || '',
    grievanceDesignation: doc.grievanceDesignation || 'Grievance Officer',
    grievanceEmail: doc.grievanceEmail || '',
    grievancePhone: doc.grievancePhone || '',
    contactIntro: intro || STORE_DEFAULTS.contactIntro,
    themePrimary: normalizeStoredThemeColor(doc.themePrimary, STORE_DEFAULTS.themePrimary),
    themeSecondary: normalizeStoredThemeColor(doc.themeSecondary, STORE_DEFAULTS.themeSecondary),
  };
}

function normalizeStoredThemeColor(value, fallback) {
  const raw = String(value || '').trim();
  const match = raw.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!match) return fallback;
  const hex = match[1].length === 3 ? match[1].split('').map((part) => part + part).join('') : match[1];
  return `#${hex.toUpperCase()}`;
}
