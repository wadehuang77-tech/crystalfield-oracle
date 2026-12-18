# AI 專屬冥想

## 目前狀態

- AI 文字生成只在 Cloudflare Worker 伺服器端呼叫 OpenAI；前端不持有或讀取 API 金鑰。
- Worker 必須設定 `OPENAI_API_KEY` Secret；可選擇設定 `OPENAI_MODEL`。
- 目前沒有已設定的 TTS 供應商，因此只提供 AI 文字稿。介面會顯示「語音功能尚未開放」，不會假裝已有音檔。
- 收藏與取消收藏需要登入，資料以登入會員 ID 隔離。
- 重新生成會保留原紀錄並建立新紀錄；伺服器端每個 IP 每小時最多 5 次生成。

## Migration

資料表 migration：`d1/migrations/050_ai_meditation.sql`。

目前專案沒有可用的本機 D1 設定；先前已依專案使用的遠端 D1 `bolt-tarot-customer` 執行並確認成功。若要在開發資料庫套用，請先建立對應 Wrangler D1 設定，再使用：

```powershell
npx wrangler d1 execute <開發資料庫名稱> --local --file=./d1/migrations/050_ai_meditation.sql
```

不要把開發 migration 指令改成 `--remote`，除非已確認目標就是正式資料庫並完成審核。

## TTS

目前尚未設定 TTS 供應商、TTS API 金鑰或 TTS 模型環境變數。若要開放語音，需要先選定供應商，再新增僅存在 Worker 的 Secret／變數、伺服器端呼叫、R2 音檔保存與播放權限控制；前端不應接觸任何 TTS 金鑰。
