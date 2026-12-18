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
