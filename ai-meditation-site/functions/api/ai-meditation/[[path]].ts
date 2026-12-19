interface Env {
  DB: D1Database;
  OPENAI_API_KEY: string;
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

const systemPrompt = `你是繁體中文冥想引導稿寫作者。只輸出可直接朗讀的冥想稿，不要標題、分析、提示詞、條列說明或泛泛鼓勵。
先回應使用者實際提供的困擾，再安排自然連貫的安頓身體、呼吸或感官覺察、面對當下困擾，以及溫和可執行的收尾練習。依問題選擇合適的順序：壓力或焦慮偏向安定與回到當下；疲憊偏向休息與恢復；人際或感情困擾偏向辨認感受與界線；人生轉變偏向整理不確定感與下一步。不要診斷、虛構背景、保證效果，也不要要求使用者原諒、放下或立刻改變。使用「如果你願意」「可以試著」等邀請式語氣。資訊不足時，以開放式覺察提問代替猜測。讓語句自然、有口說節奏，內容長度符合使用者指定分鐘數，避免每次使用相同開場、比喻、段落順序或結尾。`;

export const onRequest: PagesFunction<Env> = async ({ request, env, params }) => {
  const path = Array.isArray(params.path) ? params.path : params.path ? [params.path] : [];
  if (request.method === 'GET' && path.length === 1) {
    const row = await env.DB.prepare('SELECT id, feelings, note, goal, duration_minutes, content, is_favorite, created_at FROM ai_meditation_sessions WHERE id=?').bind(path[0]).first();
    return row ? json({ id: row.id, title: row.goal || '專屬冥想引導', script: row.content, content: row.content, feelings: JSON.parse(String(row.feelings)), note: row.note, goal: row.goal, durationMinutes: row.duration_minutes, isFavorite: Boolean(row.is_favorite), createdAt: row.created_at }) : json({ error: '找不到冥想稿' }, 404);
  }
  if (request.method === 'POST' && path.length === 2 && path[1] === 'favorite') {
    await env.DB.prepare('UPDATE ai_meditation_sessions SET is_favorite = CASE is_favorite WHEN 0 THEN 1 ELSE 0 END WHERE id=?').bind(path[0]).run();
    const row = await env.DB.prepare('SELECT is_favorite FROM ai_meditation_sessions WHERE id=?').bind(path[0]).first<{is_favorite:number}>();
    return row ? json({ id: path[0], isFavorite: Boolean(row.is_favorite) }) : json({ error: '找不到冥想稿' }, 404);
  }
  if (request.method !== 'POST' || path.length) return json({ error: 'Method not allowed' }, 405);
  const body = await request.json<any>();
  const feelings = Array.isArray(body.feelings) ? body.feelings.filter((item: unknown) => typeof item === 'string').slice(0, 10) : [];
  const note = typeof body.note === 'string' ? body.note.slice(0, 1200) : '';
  const goal = typeof body.goal === 'string' ? body.goal.slice(0, 100) : '';
  const durationMinutes = [3, 5, 10].includes(Number(body.durationMinutes)) ? Number(body.durationMinutes) : 5;
  if (!feelings.length) return json({ error: '請至少選擇一種感受。' }, 400);
  if (!env.OPENAI_API_KEY) return json({ error: 'AI 服務尚未設定。' }, 503);
  const userPrompt = JSON.stringify({ 身心狀態: feelings, 補充內容: note, 目標: goal, 冥想長度分鐘: durationMinutes });
  const ai = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4o-mini', temperature: 0.85, max_output_tokens: durationMinutes * 230, input: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }] }) });
  const result = await ai.json<any>();
  if (!ai.ok) return json({ error: '生成失敗，請稍後重試。' }, 502);
  const content = typeof result.output_text === 'string' ? result.output_text.trim() : result.output?.flatMap((item:any) => item.content ?? []).map((item:any) => item.text ?? '').join('').trim();
  if (!content) return json({ error: '生成內容為空。' }, 502);
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO ai_meditation_sessions (id, feelings, note, goal, duration_minutes, content) VALUES (?, ?, ?, ?, ?, ?)').bind(id, JSON.stringify(feelings), note, goal, durationMinutes, content).run();
  return json({ id });
};
