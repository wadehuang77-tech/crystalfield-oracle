# AI 專屬冥想

獨立的 Vite/React 前端，透過 `VITE_API_BASE` 呼叫既有 Worker API。前端不放置 `OPENAI_API_KEY`。

## 本機

```powershell
npm install
$env:VITE_API_BASE="http://localhost:8787"
npm run dev
```

## 建置與部署

```powershell
npm run typecheck
npm run build
npm run preview
```

部署 `dist/` 到新的靜態網站主機，正式環境可設定 `VITE_API_BASE=https://api.crystalfield101.com`。新網站正式網域尚未提供，需確認後將其加入 Worker `ALLOWED_ORIGINS`；目前主站來源不可移除。

TTS 尚未設定，頁面會顯示「語音功能尚未開放，目前提供文字稿。」會員登入、收藏與重新生成沿用既有 API 的 cookie 權限流程。

## Google 登入與每日訪客統計

本專案使用 Cloudflare Pages Functions + D1。先執行 migration：

```powershell
npx wrangler d1 migrations apply ai-meditation-site --remote
```

在 Pages Production secrets 設定 `.env.example` 中的 `GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`、`SESSION_SECRET`、`VISITOR_HASH_SECRET`；設定 `ADMIN_EMAILS`（逗號分隔、大小寫不敏感）與可選的 `VISITOR_RETENTION_DAYS`。

Google Cloud OAuth Web application 的 Authorized redirect URI：

```text
https://<你的-pages-網域>/api/auth/callback
```

登入入口為 `/api/auth/login`。管理統計 API 為 `/api/admin/visitors`，只有 `ADMIN_EMAILS` 中的 Google Email 可讀取。訪客統計使用 Cloudflare 提供的 `CF-Connecting-IP`，只保存 HMAC 雜湊與台灣日期，不保存明文 IP；`VISITOR_RETENTION_DAYS` 到期清理。若部署平台未提供可信任 IP，統計會安全地回傳未計數，不採用可偽造的 `X-Forwarded-For`。
