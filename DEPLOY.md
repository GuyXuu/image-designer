# 部署到 Vercel — 完整步骤

本项目的「图生图」需要把上传的图片转换成公网可访问的 URL（GPTsAPI 服务端要主动抓取）。最省心的方案是使用 **Vercel Blob**：部署时直接拿到 `https://*.public.blob.vercel-storage.com/...` 这种公开 URL。

---

## 步骤 1：把代码推到 GitHub（推荐）

如果还没有远端仓库：

```bash
cd D:\Image-designer\image-designer
git init
git add .
git commit -m "initial commit"
# 在 GitHub 网页上建一个空仓库 image-designer，然后：
git remote add origin https://github.com/<你的用户名>/image-designer.git
git branch -M main
git push -u origin main
```

> 也可以跳过 GitHub，直接用 `npx vercel` 从本地推送，但 GitHub 路径方便后续改完一推就自动重新部署。

## 步骤 2：在 Vercel 导入项目

1. 打开 https://vercel.com/new
2. 选择刚才推送的仓库 `image-designer` → **Import**
3. Framework 会自动识别为 **Next.js**，保持默认即可
4. **Environment Variables** 里先填一个：
   - `GPTSAPI_KEY` = `sk-WfA70082b34c9d8cb57bba83a6222731334376769ceTj3lv`（你 .env.local 里的 key）

   `BLOB_READ_WRITE_TOKEN` 暂时不用填，下一步 Vercel 会自动注入。

5. 点击 **Deploy**，等待第一次部署完成（约 1–2 分钟）

## 步骤 3：开通 Vercel Blob 存储

部署完成后：

1. 进入项目 Dashboard → 顶部 Tab 选 **Storage**
2. 点 **Create Database** → 选 **Blob** → 给 store 起个名字（例如 `image-designer-blob`）→ Create
3. Vercel 会询问「关联到哪些项目」：选中本项目 → **Connect**
4. 关联后，Vercel 会自动把 `BLOB_READ_WRITE_TOKEN` 写进项目的环境变量

## 步骤 4：触发重新部署

新加的环境变量需要重新部署才会生效：

- 项目 Dashboard → **Deployments** Tab → 找最新一次部署 → 右侧菜单 → **Redeploy**

## 步骤 5：测试图生图

1. 打开部署后的 URL（形如 `https://image-designer-xxx.vercel.app`）
2. 上传一张图片，写描述，点击生成
3. 后端会：
   - 把图片传到 Blob → 拿到 `https://....public.blob.vercel-storage.com/edits/...`
   - 把这个 URL 传给 GPTsAPI
   - 轮询直到出图

---

## 可选：本地也能跑图生图

如果想在 `npm run dev` 下也能调通图生图：

1. Vercel 项目 → **Settings** → **Environment Variables**
2. 找到 `BLOB_READ_WRITE_TOKEN`，复制它的值
3. 粘贴到本地 `.env.local`：
   ```
   BLOB_READ_WRITE_TOKEN=vercel_blob_rw_xxxxxxxxxxxxxxx
   ```
4. 重启 `npm run dev`

这时本地也会把图片传到 Vercel Blob，GPTsAPI 也能正常抓取。

---

## 故障排查

| 现象 | 原因 | 处理 |
|------|------|------|
| `BLOB_READ_WRITE_TOKEN is not set` | 没启用 Blob 或没重新部署 | 重做步骤 3、4 |
| GPTsAPI 返回 `failed` 但没明确错误 | 图片 URL 暂时不可达 | 等几秒重试；检查 Blob 控制台里图片是否真的写进去了 |
| 上传超时 | 图片太大 | 在 `app/api/edit/route.ts` 加压缩，或限制单图 ≤ 5MB |
| 本地能跑、部署后不行 | 部署项目的环境变量缺 `BLOB_READ_WRITE_TOKEN` | 重做步骤 3、4 |

## Blob 用量管理

部署一段时间后，老的源图会越攒越多。可以：

- 在 Vercel Blob 控制台手动清理 `edits/` 路径下的旧文件
- 或者在 `lib/imageHost.ts` 加个 TTL，传图前先 `del()` 掉超过 24 小时的旧文件
- 免费档每月 5GB 存储 + 100GB 流量，对个人项目通常够用
