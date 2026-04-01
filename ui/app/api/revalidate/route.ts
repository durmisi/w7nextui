import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const secret = request.headers.get('x-revalidate-secret') || '';
  const expected = process.env.WP_WEBHOOK_SECRET || 'replace-me';

  if (!secret || secret !== expected) {
    return NextResponse.json({ message: 'Invalid secret' }, { status: 401 });
  }

  const slug = body?.slug;
  if (!slug) {
    return NextResponse.json({ message: 'Missing slug in body.' }, { status: 400 });
  }

  try {
    revalidatePath(`/blog/${slug}`);
    revalidatePath(`/${slug}`);
    revalidatePath(`/projects/${slug}`);
    return NextResponse.json({ revalidated: true });
  } catch (error) {
    return NextResponse.json({ revalidated: false, error: (error as Error).message }, { status: 500 });
  }
}
