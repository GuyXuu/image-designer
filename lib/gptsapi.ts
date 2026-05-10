const BASE = process.env.GPTSAPI_BASE_URL || 'https://api.gptsapi.net';
const KEY = process.env.GPTSAPI_KEY;

const POLL_INTERVAL_MS = 2500;
const POLL_TIMEOUT_MS = 180_000;

interface SubmitResponse {
  data?: { id: string; status: string; urls?: { get: string } };
  message?: string;
  code?: number;
}

interface PollResponse {
  data?: {
    id: string;
    status: string;
    outputs?: string[];
    error?: string | null;
  };
  message?: string;
  code?: number;
}

function authHeaders() {
  if (!KEY) throw new Error('GPTSAPI_KEY is not set on the server');
  return { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
}

async function submit(path: string, body: unknown): Promise<string> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as SubmitResponse;
  if (!res.ok || json.code !== 200 || !json.data?.id) {
    throw new Error(json.message || `Submit failed: HTTP ${res.status}`);
  }
  return json.data.id;
}

async function poll(resultId: string): Promise<string> {
  const url = `${BASE}/api/v3/predictions/${resultId}/result`;
  const start = Date.now();
  while (Date.now() - start < POLL_TIMEOUT_MS) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    const res = await fetch(url, { headers: authHeaders() });
    const json = (await res.json()) as PollResponse;
    if (!res.ok) throw new Error(json.message || `Poll failed: HTTP ${res.status}`);
    const status = json.data?.status;
    if (status === 'completed') {
      const out = json.data?.outputs?.[0];
      console.log('[gptsapi] FIX-APPLIED completed, first 80 chars of output:', out?.slice(0, 80));
      if (!out) throw new Error('No output URL in completed response');
      return out;
    }
    if (status === 'failed') throw new Error(json.data?.error || 'Generation failed');
  }
  throw new Error('Generation timed out');
}

async function toDataUri(value: string): Promise<string> {
  const v = value.replace(/\s+/g, '');

  if (v.startsWith('data:')) {
    console.log('[gptsapi] FIX-APPLIED: input is already data URI');
    return v;
  }

  if (/^[A-Za-z0-9+/]+=*$/.test(v) && v.length > 100) {
    let mime = 'image/png';
    if (v.startsWith('/9j/')) mime = 'image/jpeg';
    else if (v.startsWith('R0lGOD')) mime = 'image/gif';
    else if (v.startsWith('UklGR')) mime = 'image/webp';
    console.log('[gptsapi] FIX-APPLIED: wrapping raw base64 (' + v.length + ' chars) as ' + mime);
    return `data:${mime};base64,${v}`;
  }

  let url = v;
  if (!/^https?:\/\//i.test(url)) {
    url = url.startsWith('/') ? `${BASE}${url}` : `${BASE}/${url}`;
  }
  console.log('[gptsapi] FIX-APPLIED: downloading from URL:', url);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });
  if (!res.ok) throw new Error(`Failed to download image: HTTP ${res.status} from ${url}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  const contentType = res.headers.get('content-type') || 'image/png';
  return `data:${contentType};base64,${buffer.toString('base64')}`;
}

export async function generateImage(params: {
  prompt: string;
  aspect_ratio: string;
  output_format: string;
}): Promise<string> {
  const id = await submit('/api/v3/openai/gpt-image-2-plus/text-to-image', params);
  const out = await poll(id);
  return toDataUri(out);
}

export async function editImage(params: {
  prompt: string;
  images: string[];
  aspect_ratio?: string;
  output_format: string;
}): Promise<string> {
  const id = await submit('/api/v3/openai/gpt-image-2-plus/image-edit', params);
  const out = await poll(id);
  return toDataUri(out);
}