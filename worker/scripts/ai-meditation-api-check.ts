const endpoint = process.env.AI_MEDITATION_API_URL || 'https://ai-meditation-site.pages.dev/api/ai-meditation';

const response = await fetch(endpoint, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    feelings: ['最近感到壓力大，心情緊繃'],
    note: '最近工作事情很多，晚上很難放鬆。',
    goal: '安定情緒',
    durationMinutes: 5,
  }),
});

const text = await response.text();
if (!response.ok) {
  throw new Error(`AI meditation API failed (${response.status}): ${text.slice(0, 300)}`);
}
if (!text.trim()) throw new Error('AI meditation API returned an empty response');

console.log(`AI meditation API passed (${response.status})`);
