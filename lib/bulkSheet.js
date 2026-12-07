import * as XLSX from 'xlsx';

const PRODUCT_ALIASES = {
  product_name: 'product_name',
  name: 'product_name',
  product: 'product_name',
  description: 'description',
  category_name: 'category_name',
  category: 'category_name',
  price: 'price',
  original_price: 'original_price',
  mrp: 'original_price',
  stock: 'stock',
  featured: 'featured',
  best_seller: 'best_seller',
  bestseller: 'best_seller',
  image_url: 'image_url',
  image: 'image_url',
  image_alt: 'image_alt',
  focus_keyword: 'focus_keyword',
  google_title: 'google_title',
  seo_title: 'google_title',
  google_description: 'google_description',
  meta_description: 'google_description',
  status: 'status',
};

const CATEGORY_ALIASES = {
  category_name: 'category_name',
  name: 'category_name',
  category: 'category_name',
  slug: 'slug',
  blurb: 'blurb',
  answer_text: 'answer_text',
  answer: 'answer_text',
  image_url: 'image_url',
  image: 'image_url',
  image_alt: 'image_alt',
  focus_keyword: 'focus_keyword',
  google_title: 'google_title',
  seo_title: 'google_title',
  google_description: 'google_description',
  meta_description: 'google_description',
};

const VARIANT_ALIASES = {
  product_name: 'product_name',
  name: 'product_name',
  product: 'product_name',
  voltage: 'voltage',
  current: 'current',
  capacity: 'capacity',
  battery_type: 'battery_type',
  brand: 'brand',
  warranty: 'warranty',
  combination_price: 'combination_price',
  variant_price: 'combination_price',
  price: 'combination_price',
};

export const VARIANT_FIELDS = [
  { column: 'voltage', slug: 'voltage', name: 'Voltage' },
  { column: 'current', slug: 'current-a', name: 'Current' },
  { column: 'capacity', slug: 'capacity-ah', name: 'Capacity' },
  { column: 'battery_type', slug: 'battery-type', name: 'Battery Type' },
  { column: 'brand', slug: 'brand', name: 'Brand' },
  { column: 'warranty', slug: 'warranty', name: 'Warranty' },
];

function headerKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function isHint(value) {
  const text = String(value || '').trim().toLowerCase();
  return (
    text.includes('required') ||
    text.includes('product page') ||
    text.includes('exact product') ||
    text.includes('same spelling') ||
    text.includes('zaroori')
  );
}

function isExample(value) {
  return /^example\b/i.test(String(value || '').trim());
}

function sheetMatrix(workbook, name) {
  const found = workbook.SheetNames.find((sheet) => sheet.trim().toLowerCase() === name);
  if (!found) return null;
  return XLSX.utils.sheet_to_json(workbook.Sheets[found], {
    header: 1,
    defval: '',
    raw: false,
  });
}

function parseTable(matrix, aliases, idField) {
  if (!matrix) return [];
  let headerIndex = -1;
  let columns = [];
  for (let i = 0; i < Math.min(matrix.length, 20); i += 1) {
    const mapped = (matrix[i] || []).map((cell) => aliases[headerKey(cell)] || '');
    if (mapped.includes(idField)) {
      headerIndex = i;
      columns = mapped;
      break;
    }
  }
  if (headerIndex < 0) return [];

  const records = [];
  for (let i = headerIndex + 1; i < matrix.length; i += 1) {
    const values = matrix[i] || [];
    if (values.every((cell) => String(cell || '').trim() === '')) continue;
    const record = { __row: i + 1 };
    columns.forEach((key, index) => {
      if (!key) return;
      const value = String(values[index] ?? '').trim();
      if (!record[key]) record[key] = value;
    });
    const id = record[idField] || '';
    if (!id || isHint(id) || headerKey(id) === idField) continue;
    record.__example = isExample(id);
    records.push(record);
  }
  return records;
}

export function readBulkWorkbook(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const products = sheetMatrix(workbook, 'products') || sheetMatrix(workbook, workbook.SheetNames[0]?.trim().toLowerCase());
  return {
    products: parseTable(products, PRODUCT_ALIASES, 'product_name'),
    categories: parseTable(sheetMatrix(workbook, 'categories'), CATEGORY_ALIASES, 'category_name'),
    variants: parseTable(sheetMatrix(workbook, 'variants'), VARIANT_ALIASES, 'product_name'),
  };
}

function addSheet(workbook, name, rows, widths) {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = widths.map((wch) => ({ wch }));
  sheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: rows[2].length - 1 } }];
  XLSX.utils.book_append_sheet(workbook, sheet, name);
}

export function buildTemplateBuffer() {
  const workbook = XLSX.utils.book_new();

  addSheet(
    workbook,
    'Products',
    [
      ['PEELI nahi — jo row "EXAMPLE" se shuru ho woh upload par skip hoti hai. Apna data usi columns mein likho. Laal matlab zaroori: product_name, category_name, price, stock. category_name site par nahi hai to nayi category banegi aur product usi mein jayega. image_url mein photo ka https link. description product page ka text hai.'],
      ['product_name', 'description', 'category_name', 'price', 'original_price', 'stock', 'featured', 'best_seller', 'image_url', 'image_alt', 'focus_keyword', 'google_title', 'google_description', 'status'],
      ['REQUIRED. Product page heading', 'Product page text. Used on Google when google_description is empty', 'REQUIRED. Category name. New name creates the category', 'REQUIRED. Selling price, number only', 'MRP with strike. Empty if no discount', 'REQUIRED. 0 = out of stock, page stays online', 'yes or no. Homepage Featured', 'yes or no. Homepage Best sellers', 'https link of the photo', 'One sentence about the photo', 'One topic for this page', 'Google blue link. Empty = product name', 'Google grey text. Empty = description', 'published, draft, or archived. Empty = published'],
      ['EXAMPLE — 72V 50A Lithium Charger', '72V 50A lithium charger for EV scooters. Aluminium case, cooling fan, and a 2 year warranty.', 'Lithium Battery Chargers', 2499, 2999, 12, 'no', 'yes', 'https://ik.imagekit.io/kmozd8clt/sudhaga/products/example-charger.jpg', '72V 50A lithium EV charger on a white background', '72v lithium charger', '72V 50A Lithium EV Charger', '72V 50A lithium charger for EV scooters, with cooling fan and 2 year warranty.', 'published'],
      ['EXAMPLE — 60V DC Converter Module', 'Compact 60V DC converter. The Variants sheet sets the 40A and 50A prices.', 'EXAMPLE — Fast Chargers', 1800, '', 8, 'yes', 'no', 'https://ik.imagekit.io/kmozd8clt/sudhaga/products/example-converter.jpg', '60V DC converter module', '60v dc converter', '', '', 'published'],
    ],
    [36, 55, 28, 14, 16, 14, 14, 16, 55, 40, 24, 36, 50, 16]
  );

  addSheet(
    workbook,
    'Categories',
    [
      ['Sirf NAYI categories. Jo category pehle se site par hai, uska naam Products sheet mein kaafi hai. Naam Products ke category_name se bilkul same hona chahiye. EXAMPLE se shuru hone wali row skip hoti hai.'],
      ['category_name', 'slug', 'blurb', 'answer_text', 'image_url', 'image_alt', 'focus_keyword', 'google_title', 'google_description'],
      ['REQUIRED. Same spelling as Products', 'Address, like fast-chargers. Empty = made from the name', 'Short intro under the heading', 'One or two sentences: what this category is', 'https link of the category photo', 'One sentence about the photo', 'One topic', 'Google blue link. Empty = name', 'Google grey text. Empty = blurb'],
      ['EXAMPLE — Fast Chargers', 'fast-chargers', 'Fast chargers for lithium and NMC scooter batteries.', 'Fast chargers are higher-current EV chargers that refill lithium and NMC scooter batteries.', 'https://ik.imagekit.io/kmozd8clt/sudhaga/categories/example-fast-chargers.jpg', 'Fast EV charger category', 'fast ev charger', 'Fast EV Chargers', 'Higher-current chargers for lithium and NMC scooter batteries.'],
    ],
    [32, 22, 48, 55, 55, 36, 22, 28, 50]
  );

  addSheet(
    workbook,
    'Variants',
    [
      ['Optional. Ek row = ek combination, apni price. product_name Products sheet se exact match. SKU mat likho, save par khud banega. Pehle EXAMPLE product ki yahan koi row nahi, woh bina combination ke rehta. Allowed: voltage 24V 54.6V 60V 67.2V 69.4V 72V 99V. current 2A 3A 4A 5A 6A 8A 15A 35A 40A 50A 60A. capacity 30Ah. battery_type Lithium, NMC, Lead Acid, LFP. brand ATHER GRAPHY IMP OLA QT7 SUN6 TSV ULA. warranty 1 Year, 2 Year.'],
      ['product_name', 'voltage', 'current', 'capacity', 'battery_type', 'brand', 'warranty', 'combination_price'],
      ['REQUIRED. Exact product_name', 'Leave empty if not used', 'Leave empty if not used', 'Leave empty if not used', 'Leave empty if not used', 'Leave empty if not used', 'Leave empty if not used', 'REQUIRED. Price of this combination'],
      ['EXAMPLE — 60V DC Converter Module', '60V', '40A', '', 'Lithium', '', '1 Year', 1800],
      ['EXAMPLE — 60V DC Converter Module', '60V', '50A', '', 'NMC', '', '2 Year', 2100],
    ],
    [40, 18, 18, 16, 18, 16, 16, 22]
  );

  return XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
}
