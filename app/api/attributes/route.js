import { connectDB } from '@/lib/mongodb';
import Attribute from '@/models/Attribute';
import { requireAdmin } from '@/lib/auth';
import { ok, err, catchErr } from '@/lib/utils';
import { useStaticData as isStaticDataMode } from '@/lib/dataMode';
import { attributes as defaultAttributes } from '@/lib/dummyData';

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 64);
}

function cleanValues(values) {
  if (!Array.isArray(values)) return [];
  const seen = new Set();
  const out = [];
  values.forEach((v) => {
    const clean = String(v || '').trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  });
  return out;
}

export async function GET() {
  try {
    if (isStaticDataMode()) return ok(defaultAttributes);
    await connectDB();
    let list = await Attribute.find().sort({ createdAt: 1 });
    if (list.length === 0 && defaultAttributes.length > 0) {
      const seedDocs = defaultAttributes.map((attr) => ({
        name: attr.name,
        slug: attr.slug,
        type: attr.type || 'select',
        values: attr.values || [],
      }));
      await Attribute.insertMany(seedDocs, { ordered: false }).catch(() => {});
      list = await Attribute.find().sort({ createdAt: 1 });
    }
    return ok(list);
  } catch (e) {
    return catchErr(e);
  }
}

export async function POST(req) {
  try {
    await requireAdmin();
    await connectDB();
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const slug = slugify(body?.slug || name);
    const type = ['select', 'color', 'text'].includes(body?.type) ? body.type : 'select';
    const values = cleanValues(body?.values);

    if (name.length < 1) return err('Attribute name is required', 400);
    if (!slug) return err('Valid slug is required', 400);

    const existing = await Attribute.findOne({ slug });
    if (existing) return err('An attribute with this slug already exists', 409);

    const created = await Attribute.create({ name, slug, type, values });
    return ok(created, 201);
  } catch (e) {
    return catchErr(e);
  }
}
