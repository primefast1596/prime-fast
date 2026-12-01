import { connectDB } from '@/lib/mongodb';
import Attribute from '@/models/Attribute';
import { requireAdmin } from '@/lib/auth';
import { ok, err, catchErr } from '@/lib/utils';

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

export async function GET(_, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    const attr = await Attribute.findById(id);
    if (!attr) return err('Attribute not found', 404);
    return ok(attr);
  } catch (e) {
    return catchErr(e);
  }
}

export async function PUT(req, { params }) {
  try {
    await requireAdmin();
    await connectDB();
    const { id } = await params;
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const slug = slugify(body?.slug || name);
    const type = ['select', 'color', 'text'].includes(body?.type) ? body.type : 'select';
    const values = cleanValues(body?.values);

    if (name.length < 1) return err('Attribute name is required', 400);
    if (!slug) return err('Valid slug is required', 400);

    const conflict = await Attribute.findOne({ slug, _id: { $ne: id } });
    if (conflict) return err('Another attribute already uses this slug', 409);

    const updated = await Attribute.findByIdAndUpdate(
      id,
      { name, slug, type, values },
      { new: true, runValidators: true },
    );
    if (!updated) return err('Attribute not found', 404);
    return ok(updated);
  } catch (e) {
    return catchErr(e);
  }
}

export async function DELETE(_, { params }) {
  try {
    await requireAdmin();
    await connectDB();
    const { id } = await params;
    const deleted = await Attribute.findByIdAndDelete(id);
    if (!deleted) return err('Attribute not found', 404);
    return ok({ deleted: true });
  } catch (e) {
    return catchErr(e);
  }
}
