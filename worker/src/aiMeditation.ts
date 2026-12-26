import { corsHeaders, json, readSession, type Env } from './utils';

interface MeditationBody { feelings?: unknown; note?: unknown; goal?: unknown; durationMinutes?: unknown; voice?: unknown }
const limits: Record<string, number> = { free: 1, general: 10, premium: 20, vip: 40 };
const parseFeelings = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 10) : [];
const adminEmail = 'wadehuang77@gmail.com';
const toJson = (v: unknown) => { try { return JSON.parse(String(v || '[]')); } catch { return []; } };

async function usage(env: Env, userId: string, email: string) {
  const profile = await env.DB.prepare('SELECT COALESCE(membership_tier,\'free\') AS tier FROM profile_member_metadata WHERE user_id=?').bind(userId).first<{tier:string}>();
  const month = new Date().toISOString().slice(0, 7);
  const row = await env.DB.prepare('SELECT usage_month,generation_count FROM ai_meditation_usage WHERE user_id=?').bind(userId).first<{usage_month:string;generation_count:number}>();
  const used = row?.usage_month === month ? Number(row.generation_count || 0) : 0;
  const tier = profile?.tier || 'free';
  return { month, used, tier, limit: limits[tier] || limits.free, admin: email.toLowerCase() === adminEmail };
}

export async function aiMeditation(req: Request, env: Env, id?: string, action?: string): Promise<Response> {
  const user = await readSession(req, env);
  if (!user) return json(req, env, { error: '請先登入主站會員。' }, { status: 401 });
  if (req.method === 'GET' && !id) {
    const rows = await env.DB.prepare('SELECT id,goal,feelings,duration_minutes,voice,audio_key,created_at FROM ai_meditation_sessions WHERE user_id=? AND is_favorite=1 ORDER BY created_at DESC LIMIT 50').bind(user.id).all();
    return json(req, env, { sessions: (rows.results || []).map((r: any) => ({ id:r.id,title:r.goal || '專屬冥想引導',feelings:toJson(r.feelings),durationMinutes:r.duration_minutes,voice:r.voice,audioReady:Boolean(r.audio_key),createdAt:r.created_at })) });
  }
  if (req.method === 'GET' && id) {
    const r = await env.DB.prepare('SELECT * FROM ai_meditation_sessions WHERE id=? AND user_id=?').bind(id,user.id).first<any>();
    if (!r) return json(req, env, { error:'找不到冥想稿' }, { status:404 });
    return json(req, env, { id:r.id,title:r.goal,script:r.content || r.script,feelings:toJson(r.feelings),note:r.note,goal:r.goal,voice:r.voice,durationMinutes:r.duration_minutes,isFavorite:Boolean(r.is_favorite),audioReady:Boolean(r.audio_key),createdAt:r.created_at });
  }
  if (req.method === 'POST' && id && action === 'favorite') {
    const r=await env.DB.prepare('SELECT is_favorite FROM ai_meditation_sessions WHERE id=? AND user_id=?').bind(id,user.id).first<{is_favorite:number}>();
    if (!r) return json(req,env,{error:'找不到冥想稿'},{status:404});
    await env.DB.prepare('UPDATE ai_meditation_sessions SET is_favorite=?,updated_at=datetime(\'now\') WHERE id=? AND user_id=?').bind(r.is_favorite?0:1,id,user.id).run();
    return json(req,env,{id,isFavorite:!r.is_favorite});
  }
  if (req.method === 'POST' && id && action === 'audio') {
    if (!env.ELEVENLABS_API_KEY || !env.MEDITATION_AUDIO_BUCKET) return json(req,env,{error:'語音服務尚未設定。'},{status:503});
    const r=await env.DB.prepare('SELECT content,voice,audio_key FROM ai_meditation_sessions WHERE id=? AND user_id=?').bind(id,user.id).first<any>(); if(!r)return json(req,env,{error:'找不到冥想稿'},{status:404});
    if(r.audio_key){const saved=await env.MEDITATION_AUDIO_BUCKET.get(r.audio_key);if(saved){const headers=new Headers(corsHeaders(req,env));headers.set('Content-Type','audio/mpeg');headers.set('Cache-Control','private, max-age=31536000');return new Response(saved.body,{headers})}}
    const voiceId=r.voice==='male'?env.ELEVENLABS_MALE_VOICE_ID:env.ELEVENLABS_FEMALE_VOICE_ID;if(!voiceId)return json(req,env,{error:'尚未設定對應的語音。'},{status:503});
    const modelId=env.ELEVENLABS_MODEL_ID?.trim() || 'eleven_v4';
    const audio=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,{method:'POST',headers:{'xi-api-key':env.ELEVENLABS_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({text:r.content,model_id:modelId})});if(!audio.ok||!audio.body){let detail='未知錯誤';try{const body=await audio.json<any>();detail=body?.detail?.message||body?.detail?.status||body?.detail||detail;}catch{}return json(req,env,{error:`語音服務錯誤（${audio.status}）：${String(detail).slice(0,180)}`},{status:502});}
    const key=`ai-meditation/${id}.mp3`;await env.MEDITATION_AUDIO_BUCKET.put(key,audio.body,{httpMetadata:{contentType:'audio/mpeg'}});await env.DB.prepare('UPDATE ai_meditation_sessions SET audio_key=?,audio_r2_key=?,updated_at=datetime(\'now\') WHERE id=?').bind(key,key,id).run();const saved=await env.MEDITATION_AUDIO_BUCKET.get(key);if(!saved)return json(req,env,{error:'語音儲存失敗'},{status:502});const headers=new Headers(corsHeaders(req,env));headers.set('Content-Type','audio/mpeg');headers.set('Cache-Control','private, max-age=31536000');return new Response(saved.body,{headers});
  }
  if (req.method !== 'POST' || id) return json(req,env,{error:'Method not allowed'},{status:405});
  const body=await req.json<MeditationBody>(); const feelings=parseFeelings(body.feelings); if(!feelings.length)return json(req,env,{error:'請至少選擇一種感受'},{status:400});
  const q=await usage(env,user.id,user.email); if(!q.admin && q.used>=q.limit)return json(req,env,{code:'QUOTA_EXCEEDED',error:`本月客製額度已用完（${q.limit} 次）。`},{status:403});
  if(!env.OPENAI_API_KEY)return json(req,env,{error:'AI 服務尚未設定。'},{status:503});
  const duration=[3,5,10].includes(Number(body.durationMinutes))?Number(body.durationMinutes):5; const note=typeof body.note==='string'?body.note.slice(0,1200):''; const goal=typeof body.goal==='string'?body.goal.slice(0,100):''; const voice=body.voice==='male'?'male':'female';
  const ai=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:env.OPENAI_MODEL||'gpt-4o-mini',max_output_tokens:duration*500,input:`請用繁體中文寫一篇約${duration}分鐘、可直接朗讀的冥想引導。使用者感受：${feelings.join('、')}。補充：${note}。目標：${goal}。只輸出引導全文。`})});
  const result=await ai.json<any>();
  const generatedContent=typeof result.output_text==='string'
    ? result.output_text.trim()
    : Array.isArray(result.output)
      ? result.output.flatMap((item:any) => Array.isArray(item.content) ? item.content.map((part:any) => part.text || '') : []).join('').trim()
      : '';
  const content=q.tier === 'free' ? [...generatedContent].slice(0, 300).join('').trim() : generatedContent;
  if(!ai.ok||!content)return json(req,env,{error:'生成失敗，請稍後重試。'},{status:502});
  const idNew=crypto.randomUUID(), now=new Date().toISOString(); await env.DB.prepare('INSERT INTO ai_meditation_sessions (id,user_id,feelings,note,goal,title,script,content,duration_minutes,voice,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(idNew,user.id,JSON.stringify(feelings),note,goal||'專屬冥想引導',goal||'專屬冥想引導',content,content,duration,voice,'completed',now,now).run();
  if(!q.admin)await env.DB.prepare('INSERT INTO ai_meditation_usage(user_id,usage_month,generation_count) VALUES(?,?,1) ON CONFLICT(user_id) DO UPDATE SET usage_month=excluded.usage_month,generation_count=CASE WHEN ai_meditation_usage.usage_month=excluded.usage_month THEN ai_meditation_usage.generation_count+1 ELSE 1 END,updated_at=datetime(\'now\')').bind(user.id,q.month).run();
  return json(req,env,{id:idNew});
}
