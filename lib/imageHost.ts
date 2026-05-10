import { put } from '@vercel/blob';
import { randomBytes } from 'crypto';

/**
 * 把上传的图片放到 Vercel Blob，返回一个公网可访问的 URL，
 * 供 GPTsAPI 抓取（它的服务器需要能 GET 到这个 URL）。
 *
 * 需要环境变量：BLOB_READ_WRITE_TOKEN
 *  - 部署到 Vercel 后，在项目里启用 Blob Store 会自动注入
 *  - 本地 dev：从 Vercel 项目设置里复制该 token 到 .env.local
 */
export async function uploadImage(
  buffer: Buffer,
  filename: string,
  mime: string
): Promise<string> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error(
      'BLOB_READ_WRITE_TOKEN is not set. ' +
        '请在 Vercel 项目里启用 Blob Store，并把 token 配置到环境变量。'
    );
  }

  // 给文件加个随机前缀，避免重名覆盖；保留原始扩展名便于排查
  const ext = filename.includes('.') ? filename.slice(filename.lastIndexOf('.')) : '';
  const safeBase = (filename.replace(/\.[^.]*$/, '') || 'input').replace(/[^a-zA-Z0-9_-]/g, '_');
  const key = `edits/${Date.now()}-${randomBytes(6).toString('hex')}-${safeBase}${ext}`;

  const blob = await put(key, buffer, {
    access: 'public',
    contentType: mime || 'application/octet-stream',
    addRandomSuffix: false, // 已经手动加随机后缀
  });

  console.log('[imageHost] uploaded to Vercel Blob:', blob.url);
  return blob.url;
}
