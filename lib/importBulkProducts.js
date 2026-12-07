import Category from '@/models/Category';
import Product from '@/models/Product';
import Attribute from '@/models/Attribute';
import { productSchema } from '@/validations/productValidation';
import { assignSkus, mergeAttributeSkus } from '@/lib/sku';
import { VARIANT_FIELDS, readBulkWorkbook } from '@/lib/bulkSheet';

const MAX_ROWS = 500;

function norm(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function slugify(value) {
  const slug = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
  return slug || 'item';
}

function numberOrNull(value) {
  if (value == null || String(value).trim() === '') return null;
  const parsed = Number(String(value).replace(/[₹,\s]/g, ''));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function flag(value) {
  const text = String(value || '').trim().toLowerCase();
  if (!text) return null;
  if (['yes', 'y', 'true', '1'].includes(text)) return true;
  if (['no', 'n', 'false', '0'].includes(text)) return false;
  return undefined;
}

function httpUrl(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (/^https?:\/\//i.test(text)) return text;
  return null;
}

async function uniqueSlug(Model, preferred, exceptId) {
  const base = slugify(preferred);
  let slug = base;
  let n = 2;
  while (true) {
    const found = await Model.findOne({ slug }).select('_id');
    if (!found || String(found._id) === String(exceptId || '')) return slug;
    slug = `${base.slice(0, 70)}-${n}`;
    n += 1;
  }
}

function issueMessage(error) {
  const issue = error?.issues?.[0] || error?.errors?.[0];
  if (!issue) return 'This row could not be saved';
  const path = Array.isArray(issue.path) && issue.path.length ? `${issue.path.join('.')}: ` : '';
  return `${path}${issue.message}`;
}

function combinationOptions(row) {
  return VARIANT_FIELDS.flatMap((field) => {
    const value = String(row[field.column] || '').trim();
    if (!value) return [];
    return [{ name: field.name, slug: field.slug, value }];
  });
}

export async function importBulkProducts(buffer) {
  const tables = readBulkWorkbook(buffer);
  const errors = [];
  const summary = { created: 0, updated: 0, categoriesCreated: 0, skippedExamples: 0 };

  const productRows = tables.products.filter((row) => {
    if (!row.__example) return true;
    summary.skippedExamples += 1;
    return false;
  });
  const categoryRows = tables.categories.filter((row) => {
    if (!row.__example) return true;
    summary.skippedExamples += 1;
    return false;
  });
  const variantRows = tables.variants.filter((row) => {
    if (!row.__example) return true;
    summary.skippedExamples += 1;
    return false;
  });

  if (!productRows.length && !categoryRows.length) {
    const error = new Error('No product rows found. Example rows are skipped — add your own rows under the header.');
    error.status = 400;
    throw error;
  }
  if (productRows.length > MAX_ROWS) {
    const error = new Error(`Upload at most ${MAX_ROWS} products at a time.`);
    error.status = 400;
    throw error;
  }

  const categories = await Category.find();
  const categoryByName = new Map(categories.map((category) => [norm(category.name), category]));
  const products = await Product.find();
  const productByName = new Map(products.map((product) => [norm(product.name), product]));

  const categoryExtras = new Map();
  categoryRows.forEach((row) => {
    categoryExtras.set(norm(row.category_name), row);
  });

  async function ensureCategory(name) {
    const key = norm(name);
    if (!key) return null;
    const extras = categoryExtras.get(key);
    let category = categoryByName.get(key);
    const image = httpUrl(extras?.image_url || '');
    if (!category) {
      const slug = await uniqueSlug(Category, extras?.slug || name);
      category = await Category.create({
        name: String(name).trim().replace(/\s+/g, ' '),
        slug,
        blurb: extras?.blurb || '',
        answerText: extras?.answer_text || '',
        image: image || '',
        imageAlt: extras?.image_alt || '',
        focusKeyword: extras?.focus_keyword || '',
        seoTitle: extras?.google_title || '',
        metaDescription: extras?.google_description || '',
      });
      categoryByName.set(key, category);
      summary.categoriesCreated += 1;
      return category;
    }
    if (extras) {
      if (extras.blurb) category.blurb = extras.blurb;
      if (extras.answer_text) category.answerText = extras.answer_text;
      if (image) category.image = image;
      if (extras.image_alt) category.imageAlt = extras.image_alt;
      if (extras.focus_keyword) category.focusKeyword = extras.focus_keyword;
      if (extras.google_title) category.seoTitle = extras.google_title;
      if (extras.google_description) category.metaDescription = extras.google_description;
      await category.save();
    }
    return category;
  }

  for (const row of categoryRows) {
    if (row.image_url && httpUrl(row.image_url) == null) {
      errors.push({ sheet: 'Categories', row: row.__row, message: 'image_url was skipped. It must start with http:// or https://' });
    }
    try {
      await ensureCategory(row.category_name);
    } catch (error) {
      errors.push({ sheet: 'Categories', row: row.__row, message: error.message || 'Could not save category' });
    }
  }

  const variantsByProduct = new Map();
  for (const row of variantRows) {
    const key = norm(row.product_name);
    const options = combinationOptions(row);
    const price = numberOrNull(row.combination_price);
    if (!options.length || price == null || price < 0) {
      errors.push({
        sheet: 'Variants',
        row: row.__row,
        message: 'Add at least one attribute and a combination price of 0 or more',
      });
      continue;
    }
    const list = variantsByProduct.get(key) || [];
    const comboKey = options
      .map((option) => `${option.slug}:${option.value}`)
      .sort()
      .join('|');
    if (list.some((item) => item.comboKey === comboKey)) {
      errors.push({ sheet: 'Variants', row: row.__row, message: 'This combination is already on the sheet' });
      continue;
    }
    list.push({ comboKey, price, options, row: row.__row });
    variantsByProduct.set(key, list);
  }

  const touchedProducts = new Set();
  const attributeValues = new Map();

  for (const row of productRows) {
    const name = String(row.product_name || '').trim().replace(/\s+/g, ' ');
    if (name.length < 2) {
      errors.push({ sheet: 'Products', row: row.__row, message: 'product_name must be at least 2 characters' });
      continue;
    }
    const price = numberOrNull(row.price);
    const stock = numberOrNull(row.stock);
    const original = numberOrNull(row.original_price);
    const featured = flag(row.featured);
    const bestSeller = flag(row.best_seller);
    const image = httpUrl(row.image_url);
    if (!row.category_name) {
      errors.push({ sheet: 'Products', row: row.__row, message: 'category_name is required' });
      continue;
    }
    if (price == null || price <= 0) {
      errors.push({ sheet: 'Products', row: row.__row, message: 'price must be a number greater than 0' });
      continue;
    }
    if (stock == null || stock < 0) {
      errors.push({ sheet: 'Products', row: row.__row, message: 'stock must be 0 or more' });
      continue;
    }
    if (row.original_price && (original == null || original <= 0)) {
      errors.push({ sheet: 'Products', row: row.__row, message: 'original_price must be a number greater than 0' });
      continue;
    }
    if (featured === undefined) {
      errors.push({ sheet: 'Products', row: row.__row, message: 'featured must be yes or no' });
      continue;
    }
    if (bestSeller === undefined) {
      errors.push({ sheet: 'Products', row: row.__row, message: 'best_seller must be yes or no' });
      continue;
    }
    if (row.image_url && image == null) {
      errors.push({ sheet: 'Products', row: row.__row, message: 'image_url was skipped. It must start with http:// or https://' });
    }

    let category;
    try {
      category = await ensureCategory(row.category_name);
    } catch (error) {
      errors.push({ sheet: 'Products', row: row.__row, message: error.message || 'Could not save category' });
      continue;
    }
    if (!category) continue;

    const key = norm(name);
    const variantList = variantsByProduct.get(key) || [];
    const attributes = variantList.map((variant) => ({ price: variant.price, options: variant.options }));
    const payload = {
      name,
      description: row.description || '',
      price,
      stock,
      category: String(category._id),
      featured: featured ?? false,
      bestSeller: bestSeller ?? false,
      seoTitle: row.google_title || '',
      metaDescription: row.google_description || '',
      focusKeyword: row.focus_keyword || '',
      imageAlt: row.image_alt || '',
      image: image || '',
      attributes,
    };
    if (original) payload.originalPrice = original;

    const parsed = productSchema.safeParse(payload);
    if (!parsed.success) {
      errors.push({ sheet: 'Products', row: row.__row, message: issueMessage(parsed.error) });
      continue;
    }

    try {
      const existing = productByName.get(key);
      if (existing) {
        existing.name = parsed.data.name;
        existing.description = parsed.data.description || existing.description || '';
        existing.price = parsed.data.price;
        existing.stock = parsed.data.stock;
        existing.category = category._id;
        if (parsed.data.originalPrice) existing.originalPrice = parsed.data.originalPrice;
        if (image) existing.image = image;
        if (row.image_alt) existing.imageAlt = row.image_alt;
        if (row.focus_keyword) existing.focusKeyword = row.focus_keyword;
        if (row.google_title) existing.seoTitle = row.google_title;
        if (row.google_description) existing.metaDescription = row.google_description;
        if (featured != null) existing.featured = featured;
        if (bestSeller != null) existing.bestSeller = bestSeller;
        if (variantsByProduct.has(key)) {
          existing.attributes = mergeAttributeSkus(existing.attributes, parsed.data.attributes);
          existing.markModified('attributes');
        }
        await assignSkus(existing);
        summary.updated += 1;
      } else {
        const slug = await uniqueSlug(Product, name);
        const created = new Product({ ...parsed.data, slug, category: category._id });
        await assignSkus(created);
        productByName.set(key, created);
        summary.created += 1;
      }
      touchedProducts.add(key);
      variantList.forEach((variant) => {
        variant.options.forEach((option) => {
          const bucket = attributeValues.get(option.slug) || new Set();
          bucket.add(option.value);
          attributeValues.set(option.slug, bucket);
        });
      });
    } catch (error) {
      errors.push({ sheet: 'Products', row: row.__row, message: error.message || 'Could not save product' });
    }
  }

  for (const [key, list] of variantsByProduct) {
    if (touchedProducts.has(key)) continue;
    const sample = list[0];
    errors.push({
      sheet: 'Variants',
      row: sample.row,
      message: 'No matching product_name on the Products sheet',
    });
  }

  for (const [slug, values] of attributeValues) {
    const attribute = await Attribute.findOne({ slug });
    if (!attribute) continue;
    const known = new Set(attribute.values || []);
    let changed = false;
    values.forEach((value) => {
      if (!known.has(value)) {
        attribute.values.push(value);
        known.add(value);
        changed = true;
      }
    });
    if (changed) await attribute.save();
  }

  return { ...summary, errors: errors.slice(0, 40) };
}
