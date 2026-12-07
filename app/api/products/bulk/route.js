import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/auth';
import { ok, err, catchErr } from '@/lib/utils';
import { buildTemplateBuffer } from '@/lib/bulkSheet';
import { importBulkProducts } from '@/lib/importBulkProducts';

export async function GET() {
  try {
    await requireAdmin();
    const body = buildTemplateBuffer();
    return new NextResponse(body, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="sudhaga-products.xlsx"',
      },
    });
  } catch (error) {
    return catchErr(error);
  }
}

export async function POST(req) {
  try {
    await requireAdmin();
    await connectDB();
    const form = await req.formData();
    const file = form.get('file');
    if (!file || typeof file === 'string') return err('Choose an Excel file');
    const name = String(file.name || '').toLowerCase();
    if (!name.endsWith('.xlsx') && !name.endsWith('.xls')) {
      return err('Upload an .xlsx or .xls file');
    }
    if (file.size > 8 * 1024 * 1024) return err('File must be 8 MB or smaller');
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await importBulkProducts(buffer);
    return ok(result);
  } catch (error) {
    if (error.status === 400) return err(error.message);
    return catchErr(error);
  }
}
