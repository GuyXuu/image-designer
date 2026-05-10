import { NextRequest, NextResponse } from 'next/server';
import { generateImage } from '@/lib/gptsapi';

export const runtime = 'nodejs';
export const maxDuration = 300; // poll loop can run up to 3 min

export async function POST(req: NextRequest) {
  try {
    const { prompt, aspect_ratio, output_format } = (await req.json()) as {
      prompt?: string;
      aspect_ratio?: string;
      output_format?: string;
    };

    if (!prompt || prompt.trim().length === 0) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const imageUrl = await generateImage({
      prompt: prompt.trim(),
      aspect_ratio: aspect_ratio || '1:1',
      output_format: output_format || 'png',
    });

    return NextResponse.json({ imageUrl });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[generate]', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
