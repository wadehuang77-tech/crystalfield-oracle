interface Env {
  DB: D1Database;
  OPENAI_API_KEY: string;
  ELEVENLABS_API_KEY?: string;
  ELEVENLABS_MALE_VOICE_ID?: string;
  ELEVENLABS_FEMALE_VOICE_ID?: string;
  ELEVENLABS_MODEL_ID?: string;
  AUDIO_BUCKET: R2Bucket;
  SESSION_SECRET?: string;
  ADMIN_EMAILS?: string;
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const sessionHash = async (value:string, secret:string) => { const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']); const out=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(value)); return [...new Uint8Array(out)].map(n=>n.toString(16).padStart(2,'0')).join(''); };

const systemPrompt = `你是繁體中文冥想引導稿寫作者。只輸出可直接朗讀的冥想稿，不要標題、分析、提示詞、條列說明或泛泛鼓勵。
先從使用者實際提供的身心狀態與補充內容辨識核心困擾，再選擇一至數個真正適合的練習。壓力可辨認壓力來源、感受支撐並找一個當下小步驟；焦慮或想太多可回到感官與可掌握的事物，不要求停止思考或強迫深呼吸；疲憊以休息、減少要求和照顧當下需要為主，不要求積極振作；人際或感情困擾可辨認自己的感受與需要，探索適合自己的界線，不替任何一方下判斷；人生轉變可整理不確定感並找出目前能採取的一小步。這些只是方向，必須依實際輸入調整，不能把例句原封不動套用。
不要每次使用相同的開場、段落順序、呼吸練習、身體掃描或固定意象（例如雲朵）。不為了變化而堆疊意象；可改用感官覺察、情緒辨認、內在提問、想像場景或日常小行動。不要診斷、虛構背景、保證效果，也不要要求使用者原諒、放下或立刻改變。不要強迫閉眼、深呼吸或接受可能不舒服的練習；請提供跳過練習、改注意周遭環境的選擇。使用「如果你願意」「可以試著」等邀請式語氣。資訊不足時只做一般安定引導並以開放式覺察提問代替猜測，不假裝知道使用者的困擾。讓語句自然、有口說節奏，內容長度符合使用者指定分鐘數。`;

const emotionGuides: Record<string, string> = {
  '放鬆冥想': '約10分鐘。從頭到腳漸進覺察，特別停留眉心、肩頸與腹部；每處依序察覺緊繃、讓吐氣自然帶來一點鬆開，再感受身體變輕。語氣溫柔緩慢，呼吸不勉強，收尾慢慢睜眼。',
  '深度助眠與睡前關機': '約15分鐘。用舒服的長吐氣陪伴身體逐段沉進床面，念頭出現時像看見一盞燈逐漸熄下。句子越來越短，停頓越來越長，不安排喚醒式結尾，也不要求一定睡著。',
  '晨間清醒與呼吸校準': '約7分鐘。從剛醒的身體與光線開始，觀察自然呼吸，選一個今日狀態詞，練習被打擾時回到這個詞。清爽明亮但不亢奮，最後輕柔伸展起身。',
  '情緒急救與焦慮拆彈': '約3分鐘。開頭立即提供可睜眼進行的雙腳踩地與自然呼吸；可試著吸4秒、吐6秒，不舒服就回到自然呼吸，為情緒命名。若胸痛劇烈持續或呼吸困難，提醒立即就醫或撥119；若有自傷念頭，提供1925。',
  '專注力與心流啟動': '約5分鐘。數息10次，把雜念暫放在想像的便條上，鎖定一個任務並預想第一個動作。語氣俐落清晰，結尾倒數3、2、1直接開始。',
  '正念呼吸與當下校準': '約8分鐘。不控制呼吸，只觀察自然呼吸；分心時採用發現、標記「在想事情」、回到呼吸，每次回來都是練習。最後把覺察擴展到周圍聲音與身體，再睜眼。',
  '下班切換與能量抽離': '約8分鐘。設計關門儀式，把待辦、反覆回想的對話與殘留情緒暫放門內並關門，抖鬆肩膀，像脫下外套一樣切換，最後選一個今晚想要的狀態。',
  '靜心與空間隔絕': '約10分鐘。可全程睜眼，先提醒開車或騎車勿使用；選引擎聲、冷氣聲或呼吸作錨點，想像安靜空間隨呼吸展開，其他聲音在外層流過，並持續留意周遭安全。',
  '身體掃描與感官歸位': '約8分鐘。依序覺察呼吸、心跳、觸覺與腳底支撐，只感受不修正；感受不到心跳沒關係，若注意心跳不舒服就回到觸覺，最後環顧四周。',
  '週末慢下來與無罪惡休息': '約10分鐘。把待辦清單暫放一旁，辨認「我應該做點什麼」的聲音但不爭辯，手放胸口並給自己允許。不要用休息為了走更遠的說法，結尾留長空白。',
  '找回自信與內在力量': '約8分鐘。把自我懷疑視為一個念頭，回想一件真實撐過或做到的小事，重溫當時的身體感受並辨認自己的特質。語氣沉穩篤定，不喊口號，最後選一句自己相信得了的話。',
  '自我慈悲與停止苛責': '約10分鐘。想起一件輕微失誤，聽見內在批評，再想像摯友遇到同樣的事你會怎麼說，把那份溫和帶回自己。承認批評可能想保護你，最後手放胸口。',
  '界線建立與不愧疚說不': '約8分鐘。回想一次想拒絕卻答應的情境，覺察身體反應，想像身邊有一道可開可關的門，練習說「這次我沒辦法」。愧疚可以存在，不代表做錯了，收尾選一個本週的小界線。',
  '高敏感與情緒過載清理': '約10分鐘。掃描身體沉重處，溫和詢問這是我的還是別人的；想像不屬於自己的重量隨吐氣離開，分不清也沒關係。低刺激、簡單意象，最後回到自己的身體輪廓。',
  '內在小孩療癒與擁抱': '約12分鐘。先建立安全想像場所，讓小時候的自己以舒服的距離出現，聽他想說什麼並回應「我看見你了」，用手環抱自己。不重現創傷細節，情緒太強時睜眼踩地並看看四周。',
  '告別比較與嫉妒轉化': '約8分鐘。想起讓自己羨慕的人，不批判嫉妒，探索它指向的渴望，回顧自己走過的路並選一個小行動。把嫉妒當成線索，最後想像放下手機回到自己的步調。',
  '完美主義鬆綁與行動力': '約6分鐘。想起拖延的事，察覺害怕什麼，想像一個六十分版本，把第一步縮小到兩分鐘能完成。語氣輕快帶一點幽默，最後倒數3、2、1去做第一步。',
  '孤獨感安放與自我陪伴': '約10分鐘。承認孤單，找到它在身體的位置，手輕放在那裡陪伴，回想曾被接住的時刻。不暗示不需要別人，結尾可選一件照顧自己的小事或聯絡一位信任的人。',
  '原諒與放下執著': '約12分鐘。選一件分量中等的遺憾，允許生氣、難過與後悔，看見當時的自己所知有限，想像手中握著它並慢慢鬆開手指。原諒不等於認同傷害或恢復聯絡，還放不下也可以。',
  '真實自我與聲音表達': '約8分鐘。覺察喉嚨與胸口，回想一次吞回去的話，探索真正想說的是什麼，再整理成「我觀察到、我感受到、我希望」。語氣清晰有力但不對抗，最後在心中或輕聲說出那句話。',
  '顯化冥想與願景具象化': '約10分鐘。走進願望實現後的某一天，以看見、聽見、觸摸、聞到與嚐到的日常細節感受願景，再回望一路做過的事與遇到的困難。內容具體可信，不保證結果，錨定一個畫面與手勢。',
  '財富信念與豐盛校準': '約10分鐘。覺察想到錢時的身體反應，辨認從小聽到的一句金錢信念，溫和檢視它是否仍適用，練習接收讚美、幫助與合理報酬。承認現實經濟壓力，不給投資建議。',
  '靈感下載與直覺連結': '約10分鐘。把外界意見暫放一旁，走進安靜圖書館或森林，向內提出一個問題，觀察想像兩個選項時的身體感受。直覺只是參考，重大決定仍需查證事實與諮詢專業。',
  '轉折期告別與新篇章儀式': '約10分鐘。回看目前階段，承認得到與失去，選擇要帶走與暫時留下的，把留下的裝箱封存並跨過一道門。允許捨不得，為新篇章命名，不虛構具體情境。',
  '未來自己對話': '約10分鐘。沿著時間小徑走到一年後，觀察未來自己的神情與生活，聽他回應此刻最大的擔心，收下一件象徵禮物。未來的自己不完美，不預言具體事件。',
  '事業突破與領袖氣場': '約10分鐘。站在高處看見自己創造的價值，練習平穩報出價格並面對沉默或拒絕，感受想成為的領導者。依實際處境調整，氣場來自清晰與一致，不保證事業結果。',
  '理想關係與靈魂頻率吸引': '約10分鐘。回顧關係中反覆出現的模式，描繪舒服相處時的感受，檢視自己能給什麼、害怕接受什麼，想像雙方保有界線地相處。區分戀愛與合作，不指向特定對象或暗示能改變他人。',
  '突破瓶頸與恐懼穿越': '約10分鐘。走到舒適圈邊界，為恐懼賦予形象並詢問它想保護什麼，邀請它同行，再辨認真實風險後跨出可承受的一步，最後找出48小時內的小行動，不鼓勵冒進。',
  '感恩放大與幸運體質': '約10分鐘。感謝身體，回想一位幫過自己的人，看見一件當時忽略的小幸運，想像明天主動留意三個善意。不要求對痛苦感恩、不強迫正向，將暖意放在胸口。',
  '生命使命與核心價值對齊': '約10分鐘。逐一放下外界期待，回想三個活得很像自己的時刻，從中提煉核心價值，想像年老時回望一生。使命可以平凡且持續改變，最後留下三個價值與一個小方向。',
  '焦慮緊張': '安頓並覺察胸口、肩頸或腹部緊繃；可邀請吸4秒、吐6秒，回到腳底支撐，最後找一個當下小步驟。不要說不要緊張或強迫深呼吸。',
  '心情低落': '不評判地承認低落，感受手放在心口的溫度；可使用願我被善待、願我平靜的慈心句，再帶到一個很小的善意行動。不要要求正向思考或振作。',
  '壓力很大': '讓待辦清單暫時放在一旁，辨認下顎、肩膀或胃的壓力；用三次嘆氣式呼吸，只回到此刻的一件事，帶著清楚的小優先順序收尾。',
  '生氣煩躁': '承認生氣是訊號，觀察它的位置、溫度與形狀；延長吐氣，把情緒視為升起與退去的海浪，在回應前創造一個呼吸的空間。不壓抑、不鼓勵發洩。',
  '思緒停不下來': '不要求清空大腦，以呼吸或腳底感覺作錨點；念頭出現時標註想著，再回到錨點。每次回來本身就是練習，不使用停止思考或責備語氣。',
  '感到疲憊': '允許自己暫時什麼都不用做，讓身體沉入支撐面；以極慢節奏陪伴休息，可邀請吸入恢復、吐出疲勞，不安排努力或積極振作的動作。',
  '缺乏信心': '辨認內在批評，把它看成念頭而非事實；從使用者提供的內容尋找真實經驗，以核心價值取代完美，給出具體可信的肯定，不用空洞口號。',
  '想放鬆': '從坐姿或躺姿開始，做幾次釋放式呼吸，放鬆肩、臉、手與腹部；選一個具體感官場景，描寫聲音、溫度與氣味，避免陳腔濫調。',
  '睡不好': '把未完成的事暫時交給明天，使用舒服的緩慢呼吸，讓身體逐步變重變暖；後半段越來越慢、輕、簡短，不安排喚醒式結尾，也不要求一定睡著。',
  '注意力渙散': '選定單一感官錨點，練習數息1到10；走神時採用發現、不責備、回來三步，結尾安排回到第一件任務，說明走神再回來就是鍛鍊。',
  '人際關係困擾': '讓反覆播放的對話暫時放在一旁，覺察胸口、喉嚨或胃的反應；想像自己與對方之間有舒適距離，提醒我可以有自己的界線與感受。保持中立。',
  '感情關係困擾': '承認難過、生氣、期待與矛盾都可以存在；將手放在心口，以自我慈悲陪伴，把情緒想像成不同天氣，回到我此刻需要什麼。不替聽者下結論。',
  '正在面對變化': '承認未知帶來的不安，也可能帶來空間；用呼吸建立穩定，使用渡口或換季樹的意象，盤點不論環境如何都陪著自己的資源。',
  '找不到方向': '允許還不知道，以夜霧中的提燈意象只看腳前一步；傾聽需求與價值而非急著找答案，離開時帶著問題：此刻，什麼讓我感到靠近自己？',
  '需要做決定': '先讓頭腦降速回到身體；分別放入每個選項，觀察放鬆、收緊、輕盈或沉重，再區分恐懼與直覺。只陪伴觀察，不替聽者決定。',
  '感到孤單': '承認孤單是真實感受，也有許多人經歷過；感受椅子或床的支撐，回想在乎自己的人或溫暖時刻，使用願我感到被連結、被理解，最後邀請一個小小連結行動。',
  '身體很緊繃': '用好奇取代對抗，依序覺察腳、腿、腹、手、肩、下顎與眼周；若舒服，可收緊約5秒再釋放，吐氣時感覺緊繃鬆開。若有持續疼痛，提醒諮詢醫師。',
  '想找回能量': '以喚醒而非催眠為方向，做3到5次舒服的有力吸氣與放鬆吐氣，加入輕柔伸展，想像清晨空氣或陽光，最後設定今天一個小意圖。',
  '需要被陪伴': '以我在這裡陪你但不取代真人關係的口吻，想像溫暖安靜的房間、毯子與背後支撐，邀請安心的陪伴形象，再把溫柔給自己，結尾提醒可以聯絡信任的親友。',
  '其他': '只根據補充內容開放式陪伴，不猜測背景；以感官覺察和一個可承受的小練習安頓當下。',
};

const outputRules = '用繁體中文台灣用語、第二人稱、短口語句，只輸出純文字逐句引導，不用標題或清單；自然遵循安頓→覺察→核心練習→整合→溫和收尾，使用（停頓 X 秒），不診斷、不保證療效、不評論他人對錯。若輸入有自傷或輕生念頭，停止生成冥想文，改為關心並提供安心專線1925、生命線1995、張老師1980。';
const openingStyles = ['從聽者此刻的姿勢與身體感覺說起','從一句承認今天不容易的話說起','從周遭一個細微聲音或溫度說起','從不用做對任何事的允許說起','從一個很小的問題開始'];
const imagery = ['雨後的屋簷','夜裡的海邊','清晨未散的霧','一盞放在窗邊的燈','老樹的樹根','溫熱的茶','河床上的石頭','冬天的陽光'];
const anchors = ['雙腳踩地','後背貼椅','手心溫度','鼻尖氣流','胸口起伏','下顎與舌頭'];
const techniques = ['延長吐氣','五感著陸','念頭觀察','慈心練習','漸進放鬆','意象安放','價值回溯'];
const meditationTitles = ['回到自己的節奏','給心一點空間','在此刻安頓下來','聽見內在的聲音','讓今天慢慢沉澱','一段安靜的陪伴','把注意力帶回自己','此刻，先照顧自己','在呼吸之間停留','順著內心的需要'];
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

export const onRequest: PagesFunction<Env> = async ({ request, env, params }) => {
  const path = Array.isArray(params.path) ? params.path : params.path ? [params.path] : [];
  if (request.method === 'GET' && path.length === 0) {
    const result = await env.DB.prepare('SELECT id, goal, feelings, duration_minutes, voice, audio_key, created_at FROM ai_meditation_sessions WHERE is_favorite=1 ORDER BY created_at DESC LIMIT 50').all();
    return json({ sessions: result.results.map((row: any) => ({ id: row.id, title: row.goal || '專屬冥想引導', feelings: JSON.parse(String(row.feelings || '[]')), durationMinutes: row.duration_minutes, voice: row.voice || 'female', audioReady: Boolean(row.audio_key), createdAt: row.created_at })) });
  }
  if (request.method === 'GET' && path.length === 1) {
    const row = await env.DB.prepare('SELECT id, feelings, note, goal, duration_minutes, content, voice, is_favorite, audio_key, created_at FROM ai_meditation_sessions WHERE id=?').bind(path[0]).first();
    return row ? json({ id: row.id, title: row.goal || '專屬冥想引導', script: row.content, content: row.content, feelings: JSON.parse(String(row.feelings)), note: row.note, goal: row.goal, voice: row.voice || 'female', durationMinutes: row.duration_minutes, isFavorite: Boolean(row.is_favorite), audioReady: Boolean(row.audio_key), createdAt: row.created_at }) : json({ error: '找不到冥想稿' }, 404);
  }
  if (request.method === 'POST' && path.length === 2 && path[1] === 'audio') {
    if (!env.ELEVENLABS_API_KEY) return json({ error: '語音服務尚未設定。' }, 503);
    const row = await env.DB.prepare('SELECT content, voice, audio_key FROM ai_meditation_sessions WHERE id=?').bind(path[0]).first<{content:string;voice:string;audio_key:string|null}>();
    if (!row) return json({ error: '找不到冥想稿' }, 404);
    if (row.audio_key) { const stored = await env.AUDIO_BUCKET.get(row.audio_key); if (stored) return new Response(stored.body, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } }); }
    const voiceId = row.voice === 'male' ? env.ELEVENLABS_MALE_VOICE_ID : env.ELEVENLABS_FEMALE_VOICE_ID;
    if (!voiceId) return json({ error: '尚未設定對應的語音。' }, 503);
    const audio = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, { method:'POST', headers:{'xi-api-key':env.ELEVENLABS_API_KEY,'Content-Type':'application/json'}, body:JSON.stringify({text:row.content,model_id:env.ELEVENLABS_MODEL_ID||'eleven_v4'}) });
    if (!audio.ok) return json({ error:'語音生成失敗，請稍後重試。' },502);
    const audioKey = `meditations/${path[0]}.mp3`;
    await env.AUDIO_BUCKET.put(audioKey, audio.body, { httpMetadata: { contentType: 'audio/mpeg' } });
    await env.DB.prepare('UPDATE ai_meditation_sessions SET audio_key=? WHERE id=?').bind(audioKey, path[0]).run();
    const stored = await env.AUDIO_BUCKET.get(audioKey);
    return stored ? new Response(stored.body,{status:200,headers:{'Content-Type':'audio/mpeg','Cache-Control':'public, max-age=31536000, immutable'}}) : json({ error:'語音儲存失敗，請稍後重試。' },502);
  }
  if (request.method === 'POST' && path.length === 2 && path[1] === 'favorite') {
    const existing = await env.DB.prepare('SELECT id, content, voice, audio_key, is_favorite FROM ai_meditation_sessions WHERE id=?').bind(path[0]).first<{id:string;content:string;voice:string;audio_key:string|null;is_favorite:number}>();
    if (!existing) return json({ error: '找不到冥想稿' }, 404);
    const nextFavorite = existing.is_favorite ? 0 : 1;
    if (nextFavorite && !existing.audio_key) {
      if (!env.ELEVENLABS_API_KEY) return json({ error: '語音服務尚未設定。' }, 503);
      const voiceId = existing.voice === 'male' ? env.ELEVENLABS_MALE_VOICE_ID : env.ELEVENLABS_FEMALE_VOICE_ID;
      if (!voiceId) return json({ error: '尚未設定對應的語音。' }, 503);
      const audio = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, { method:'POST', headers:{'xi-api-key':env.ELEVENLABS_API_KEY,'Content-Type':'application/json'}, body:JSON.stringify({text:existing.content,model_id:env.ELEVENLABS_MODEL_ID||'eleven_v4'}) });
      if (!audio.ok || !audio.body) return json({ error:'語音儲存失敗，請稍後重試。' },502);
      const audioKey = `meditations/${existing.id}.mp3`;
      await env.AUDIO_BUCKET.put(audioKey, audio.body, { httpMetadata: { contentType: 'audio/mpeg' } });
      await env.DB.prepare('UPDATE ai_meditation_sessions SET is_favorite=1, audio_key=? WHERE id=?').bind(audioKey, path[0]).run();
    } else await env.DB.prepare('UPDATE ai_meditation_sessions SET is_favorite=? WHERE id=?').bind(nextFavorite, path[0]).run();
    const row = await env.DB.prepare('SELECT is_favorite, audio_key FROM ai_meditation_sessions WHERE id=?').bind(path[0]).first<{is_favorite:number;audio_key:string|null}>();
    return row ? json({ id: path[0], isFavorite: Boolean(row.is_favorite), audioReady: Boolean(row.audio_key) }) : json({ error: '找不到冥想稿' }, 404);
  }
  if (request.method !== 'POST' || path.length) return json({ error: 'Method not allowed' }, 405);
  const sessionToken = request.headers.get('Cookie')?.match(/(?:^|; )session=([^;]+)/)?.[1];
  if (!sessionToken || !env.SESSION_SECRET) return json({ error: '請先登入，才能完成免費體驗並查看冥想文字。' }, 401);
  const member = await env.DB.prepare("SELECT m.id,m.membership_tier,m.monthly_generation_count,m.usage_month FROM auth_sessions s JOIN members m ON m.id=s.member_id WHERE s.token_hash=? AND s.expires_at>datetime('now')").bind(await sessionHash(sessionToken, env.SESSION_SECRET)).first<any>();
  if (!member) return json({ error: '登入狀態已過期，請重新登入後再試。' }, 401);
  const emailRow = await env.DB.prepare('SELECT email FROM members WHERE id=?').bind(member.id).first<{email:string}>();
  const tierLimits: Record<string, number> = { free: 1, general: 3, premium: 5, vip: 10 };
  const admins = (env.ADMIN_EMAILS || '').split(',').map((email: string) => email.trim().toLowerCase()).filter(Boolean);
  const isAdmin = admins.includes(String(emailRow?.email || '').trim().toLowerCase());
  const currentMonth = new Date().toISOString().slice(0,7);
  const used = member.usage_month === currentMonth ? Number(member.monthly_generation_count || 0) : 0;
  const limit = tierLimits[member.membership_tier] || 1;
  if (!isAdmin && used >= limit) return json({ code: 'QUOTA_EXCEEDED', error: `本月個人化冥想次數已用完（${limit} 次），請升級會員方案以繼續使用。` }, 403);
  const body = await request.json<any>();
  const feelings = Array.isArray(body.feelings) ? body.feelings.filter((item: unknown) => typeof item === 'string').slice(0, 10) : [];
  const note = typeof body.note === 'string' ? body.note.slice(0, 1200) : '';
  const goal = typeof body.goal === 'string' ? body.goal.slice(0, 100) : '';
  const durationMinutes = [3, 5, 10].includes(Number(body.durationMinutes)) ? Number(body.durationMinutes) : 5;
  const voice = body.voice === 'male' ? 'male' : 'female';
  const sessionTitle = goal || pick(meditationTitles);
  if (!feelings.length) return json({ error: '請至少選擇一種感受。' }, 400);
  if (!env.OPENAI_API_KEY) return json({ error: 'AI 服務尚未設定。' }, 503);
  const materials = { 開場方式: pick(openingStyles), 主意象: pick(imagery), 身體錨點: pick(anchors), 核心技巧: pick(techniques) };
  const targetWords = durationMinutes * 200;
  const userPrompt = JSON.stringify({ 輸出規則: outputRules, 身心狀態: feelings, 對應引導方向: feelings.map(item => emotionGuides[item]).filter(Boolean), 補充內容: note, 目標: goal, 冥想長度分鐘: durationMinutes, 朗讀字數: `約${targetWords}字（可在${Math.round(targetWords * 0.9)}至${Math.round(targetWords * 1.1)}字之間）`, 要求: '請依實際分鐘數寫出相應長度；3分鐘不可寫成5分鐘的長度，10分鐘必須有明顯更完整的引導與停頓。', 本次素材: materials });
  const ai = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4o-mini', temperature: 0.9, max_output_tokens: durationMinutes * 500, input: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }] }) });
  const result = await ai.json<any>();
  if (!ai.ok) return json({ error: '生成失敗，請稍後重試。' }, 502);
  let content = typeof result.output_text === 'string' ? result.output_text.trim() : result.output?.flatMap((item:any) => item.content ?? []).map((item:any) => item.text ?? '').join('').trim();
  if (!content) return json({ error: '生成內容為空。' }, 502);
  const polishPrompt = `以下是一段冥想引導文。請逐句檢查並改寫，只輸出改寫後全文。刪除空泛金句與結論式收尾，把抽象詞換成具體身體感或畫面；打散規律，讓句長與停頓不一；像對一個人輕聲說話，保留原本情緒、狀況、主意象與停頓。這是約${durationMinutes}分鐘的稿件，請維持約${targetWords}字，長度只能在${Math.round(targetWords * 0.9)}至${Math.round(targetWords * 1.1)}字之間，不得大幅縮短。不要加入標題、分析或清單。原文：\n${content}`;
  const polished = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4o-mini', temperature: 0.6, max_output_tokens: durationMinutes * 500, input: [{ role: 'system', content: '你是繁體中文冥想稿編輯，只輸出可直接朗讀的全文。' }, { role: 'user', content: polishPrompt }] }) });
  if (polished.ok) { const polishedResult = await polished.json<any>(); const revised = typeof polishedResult.output_text === 'string' ? polishedResult.output_text.trim() : polishedResult.output?.flatMap((item:any) => item.content ?? []).map((item:any) => item.text ?? '').join('').trim(); if (revised) content = revised; }
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO ai_meditation_sessions (id, feelings, note, goal, duration_minutes, content, voice) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, JSON.stringify(feelings), note, sessionTitle, durationMinutes, content, voice).run();
  if (!isAdmin) await env.DB.prepare("UPDATE members SET monthly_generation_count=?, usage_month=? WHERE id=?").bind(used + 1, currentMonth, member.id).run();
  return json({ id });
};
