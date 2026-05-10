import { NextRequest, NextResponse } from 'next/server';
import { editImage } from '@/lib/gptsapi';
import { uploadImage } from '@/lib/imageHost';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const prompt = form.get('prompt') as string | null;
    const aspectRatio = (form.get('aspect_ratio') as string | null) ?? '1:1';
    const outputFormat = (form.get('output_format') as string | null) ?? 'png';

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const files = form.getAll('image').filter((v): v is File => v instanceof File);
    if (files.length === 0) {
      return NextResponse.json({ error: 'At least one image is required' }, { status: 400 });
    }

    console.log(`[edit] uploading ${files.length} image(s) to public host...`);
    const imageUrls = await Promise.all(
      files.map(async (file) => {
        const buffer = Buffer.from(await file.arrayBuffer());
        return uploadImage(buffer, file.name || 'input.png', file.type || 'image/png');
      })
    );

    const imageUrl = await editImage({
      prompt: prompt.trim(),
      images: imageUrls,
      aspect_ratio: aspectRatio,
      output_format: outputFormat,
    });

    return NextResponse.json({ imageUrl });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[edit]', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}