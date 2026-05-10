# Atelier — gpt-image-2-plus Studio

A mobile-friendly Next.js web app for designing images with **gpt-image-2-plus** via the [GPTsAPI](https://gptsapi.net) gateway. Generate from text, or upload one-to-many images and describe how to remix them. Your API key stays server-side.

## Features

- **Create** — text-to-image generation
- **Edit** — upload up to 4 PNG/JPEG/WebP images and describe how to modify or combine them
- **Aspect & format controls** — 1:1 / 3:2 / 2:3 / 4:3 / 3:4 / 16:9 / 9:16, PNG / JPEG / WebP
- **Library** — every result is saved to IndexedDB on-device, with favorites
- **Mobile-first UI** — bottom prompt bar, slide-up settings sheet, safe-area aware
- **Async polling** — handles GPTsAPI's submit-then-poll workflow transparently

## Quick start

```bash
# 1. Install
npm install

# 2. Set your key
cp .env.local.example .env.local
# then edit .env.local and paste your GPTsAPI sk-... key

# 3. Run dev server
npm run dev
```

Open http://localhost:3000 on desktop, or your machine's LAN IP (e.g. http://192.168.1.x:3000) on your phone — both must be on the same network.

## Deploy

Vercel is the easiest path:

```bash
vercel
```

Then add `GPTSAPI_KEY` in your project's Environment Variables and redeploy. The app is reachable from any phone browser at the deployed URL.

## How it talks to GPTsAPI

The GPTsAPI endpoint is asynchronous — you submit a job and poll for the result. This app handles all of that server-side in `lib/gptsapi.ts`:

```
POST /api/v3/openai/gpt-image-2-plus/text-to-image  →  { result_id }
                                  ↓ (poll every 2.5s)
GET  /api/v3/predictions/{result_id}/result         →  { status, outputs: [url] }
```

When `status: "completed"`, the image URL is returned to the client.

For image editing, uploaded files are streamed to **Vercel Blob** (`lib/imageHost.ts`), which returns a public `https://*.public.blob.vercel-storage.com/...` URL. GPTsAPI fetches the image from that URL during the prediction job.

> **Why not data URIs?** GPTsAPI's image-edit endpoint rejects very long data URIs and requires a real fetchable URL. Vercel Blob gives us a public URL that's tied to the deployment, with no third-party image host needed.

## Cost

**$0.019 per request**, flat — regardless of aspect ratio or output format. Generation typically completes in 20–90 seconds.

## Project structure

```
app/
  layout.tsx          root HTML + viewport
  page.tsx            mounts <Studio />
  globals.css         design tokens + mobile-friendly base
  api/
    generate/route.ts POST /api/generate (text → image)
    edit/route.ts     POST /api/edit (multipart upload + prompt)
components/
  Studio.tsx          main client component, all state lives here
  SettingsSheet.tsx   bottom sheet for aspect ratio & format
  HistoryDrawer.tsx   left drawer for past generations
  icons.tsx           inline SVG icons
lib/
  gptsapi.ts          submit + poll helper
  history.ts          IndexedDB wrapper
  types.ts            shared types
```

## Image hosting

Image uploads are stored in **Vercel Blob** (public access). The API contract:

```ts
// lib/imageHost.ts
import { put } from '@vercel/blob';
const { url } = await put(key, buffer, { access: 'public', contentType: mime });
// url → https://<store-id>.public.blob.vercel-storage.com/edits/...
```

### Setup

1. Deploy this project to Vercel (`vercel` from project root).
2. In the Vercel dashboard → **Storage** tab → **Create Database** → **Blob**, attach a Blob store to the project.
3. Vercel automatically injects `BLOB_READ_WRITE_TOKEN` into the deployment. No code changes needed.
4. For local dev, copy that token from the project's **Settings → Environment Variables** into `.env.local`.

### Costs

Vercel Blob's free tier covers casual personal use (a few GB stored, plenty of bandwidth). Each uploaded source image is small (KBs–single-digit MBs), so this is cheaper than running a separate image host.

## Customize

- **Branding**: change colors in `tailwind.config.ts` (`ink`, `paper`, `ember`, `moss`) and the title in `app/layout.tsx`
- **Aspect ratios**: extend the `RATIOS` array in `components/SettingsSheet.tsx`
- **Polling timing**: tune `POLL_INTERVAL_MS` and `POLL_TIMEOUT_MS` in `lib/gptsapi.ts`
- **Multi-image edit**: the edit route already accepts multiple files; the UI caps at 4 — change in `Studio.tsx` (`.slice(0, 4)`)
