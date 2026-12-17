import { useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE, publicApi } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import EgyptianMeditationQuiz from '../components/EgyptianMeditationQuiz';

const meditationUrl = 'https://www.crystalfield101.com/meditation';
const paymentUrl = 'https://www.crystalfield101.com/meditation';

const gods = [
  ['拉 Ra', '低潮倦怠、靠表現撐著', '疲倦不是火滅了，只是正在夜航的某個時辰。'],
  ['艾西斯 Isis', '經歷破碎與失落', '即使在碎片之中，也能重新辨認愛與完整。'],
  ['哈索爾 Hathor', '緊繃麻木、忘了享受', '允許自己被滋養，喜悅不需要先換來才擁有。'],
  ['瑪特 Ma’at', '內心失衡、混亂不踏實', '回到真實與衡平，不需要迎合所有期待。'],
  ['塞赫邁特 Sekhmet', '委屈壓抑、界線被踩線', '力量不是為了摧毀，而是為了守住重要的界線。'],
  ['荷魯斯 Horus', '陷入情緒迷霧', '退半步看全局，清晰來自覺察。'],
  ['托特 Thoth', '思緒打結、表達卡關', '用文字與命名，把模糊的感受梳理成脈絡。'],
  ['阿努比斯 Anubis', '面對失去、告別與陰影', '陰影不是敵人，被陪伴之後，它會慢慢安靜下來。'],
  ['賽特 Seth', '太乖、太累、常常說好', '你不需要誰的許可，才允許自己存在。'],
  ['歐西里斯 Osiris', '階段結束、不知道下一步', '結束不是消失，而是在土裡準備發芽。'],
];

export default function EgyptianMeditationSalesPage() {
  const { user } = useAuth();
  const [ebookEmail, setEbookEmail] = useState('');
  const [ebookUnlocked, setEbookUnlocked] = useState(false);
  const [showEbookGate, setShowEbookGate] = useState(false);
  const [ebookSubmitting, setEbookSubmitting] = useState(false);
  const [ebookError, setEbookError] = useState('');
  useEffect(() => {
    const syncQuizUnlock = () => {
      const unlockedEmail = localStorage.getItem('egyptian_ebook_unlocked_email');
      if (unlockedEmail) { setEbookEmail(unlockedEmail); setEbookUnlocked(true); setShowEbookGate(false); }
    };
    syncQuizUnlock();
    window.addEventListener('egyptian-ebook-unlocked', syncQuizUnlock);
    return () => window.removeEventListener('egyptian-ebook-unlocked', syncQuizUnlock);
  }, []);
  const unlockEbook = async (event: FormEvent) => {
    event.preventDefault();
    const email = ebookEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setEbookError('請輸入有效的 Email。'); return; }
    setEbookSubmitting(true); setEbookError('');
    try {
      const result = await publicApi.saveEmail(email, 'meditation_ebook_download');
      if (!result.success) throw new Error(result.message || 'Email 提交失敗');
      localStorage.setItem('egyptian_ebook_unlocked_email', email);
      setEbookUnlocked(true);
    } catch (error) { setEbookError(error instanceof Error ? error.message : '解鎖失敗，請稍後再試。'); }
    finally { setEbookSubmitting(false); }
  };
  const downloadEbook = async (event: MouseEvent<HTMLAnchorElement>, url: string, type: 'ebook_download_epub' | 'ebook_download_pdf') => {
    event.preventDefault();
    if (!user && !ebookUnlocked) { setShowEbookGate(true); return; }
    await publicApi.track(type, { path: '/egyptian-meditation', email: user?.email || ebookEmail.trim().toLowerCase() });
    window.location.href = url;
  };
  return (
    <main className="min-h-screen bg-[#0b111b] text-[#f5ecd9]">
      <section className="relative overflow-hidden border-b border-[#c9a75b]/20 bg-[radial-gradient(circle_at_top,#46351e_0%,#151923_48%,#0b111b_100%)] px-6 py-24 text-center sm:py-32">
        <p className="mb-5 text-xs tracking-[.35em] text-[#d8bb78]">THE TEN SACRED GATES</p>
        <h1 className="mx-auto max-w-4xl font-serif text-4xl leading-tight text-[#fff8e8] sm:text-6xl">當你不知道自己怎麼了，先挑一位神，坐下來十分鐘。</h1>
        <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-[#d8d1c4]">古埃及十神冥想完整版｜10 個引導音頻 ＋ 身心靈導航電子書</p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <a href={meditationUrl} className="rounded-xl border border-[#d8bb78]/60 px-6 py-4 text-[#f0d88c]">先試聽哈索爾女神篇（免費）</a>
          <a href={`${API_BASE}/api/meditation/ebook/epub${user ? '' : `?email=${encodeURIComponent(ebookEmail.trim().toLowerCase())}`}`} onClick={(event) => void downloadEbook(event, `${API_BASE}/api/meditation/ebook/epub${user ? '' : `?email=${encodeURIComponent(ebookEmail.trim().toLowerCase())}`}`, 'ebook_download_epub')} className="rounded-xl border border-[#f0d88c]/45 px-6 py-4 text-[#f0d88c]">免費下載試閱版電子書（EPUB，手機可閱讀）</a>
          <a href={`${API_BASE}/api/meditation/ebook/pdf${user ? '' : `?email=${encodeURIComponent(ebookEmail.trim().toLowerCase())}`}`} onClick={(event) => void downloadEbook(event, `${API_BASE}/api/meditation/ebook/pdf${user ? '' : `?email=${encodeURIComponent(ebookEmail.trim().toLowerCase())}`}`, 'ebook_download_pdf')} className="rounded-xl border border-[#f0d88c]/45 px-6 py-4 text-[#f0d88c]">免費下載試閱版電子書（PDF，手機可閱讀）</a>
          {showEbookGate && !user && !ebookUnlocked && <div className="basis-full mx-auto max-w-2xl rounded-2xl border border-[#f0d88c]/30 bg-[#111827]/75 p-5 text-left">
            <p className="text-sm leading-6 text-[#f0d88c]">請先登入，或輸入 Email 後下載試閱版電子書。</p>
            <div className="mt-3 flex flex-wrap items-center gap-3"><Link to="/login" className="text-sm text-[#fff8e8] underline underline-offset-4">登入帳號</Link><span className="text-sm text-[#b8aa92]">或</span><form onSubmit={unlockEbook} className="flex min-w-[260px] flex-1 gap-2"><input type="email" value={ebookEmail} onChange={(event) => setEbookEmail(event.target.value)} placeholder="輸入 Email" className="min-h-11 min-w-0 flex-1 rounded-lg border border-[#c9a75b]/40 bg-[#071323] px-3 text-sm text-[#fff8e8]" required /><button type="submit" disabled={ebookSubmitting} className="rounded-lg bg-[#d8bb78] px-4 text-sm font-semibold text-[#101723] disabled:opacity-60">{ebookSubmitting ? '處理中…' : '解鎖下載'}</button></form></div>
            {ebookError && <p className="mt-2 text-sm text-rose-300">{ebookError}</p>}
          </div>}
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-20 px-6 py-16 sm:py-24">
        <EgyptianMeditationQuiz />
        <section className="mx-auto max-w-3xl text-center">
          <h2 className="font-serif text-3xl text-[#fff8e8]">如果你最近是這樣</h2>
          <ul className="mt-8 space-y-3 text-left leading-8 text-[#d8d1c4]">
            {['明明很累，卻停不下來，還是靠表現撐著自己','心裡有一塊碎掉的地方，不知道怎麼拼回來','對生活失去感覺，身體緊緊的','一直在忍，怒氣悶在胸口','腦袋打結，說不清楚自己想要什麼'].map(item => <li key={item} className="rounded-xl border border-[#c9a75b]/15 bg-[#111827]/75 px-5 py-3">{item}</li>)}
          </ul>
          <p className="mt-8 text-lg leading-8 text-[#f0d88c]">你不需要先把自己整理好，才有資格開始。</p>
          <p className="mt-4 leading-8 text-[#c4c9cd]">十位神祇不是要你崇拜，而是給你十個入口：在對的時候，找到對的那一面鏡子。</p>
        </section>

        <section>
          <div className="mb-8 text-center"><p className="text-xs tracking-[.3em] text-[#d8bb78]">TEN INNER DOORS</p><h2 className="mt-3 font-serif text-3xl text-[#fff8e8]">十位神，十個入口</h2></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{gods.map(([god, state, quote], i) => <article key={god} className="rounded-2xl border border-[#c9a75b]/20 bg-[#111827]/80 p-5"><span className="text-sm text-[#d8bb78]">{String(i + 1).padStart(2, '0')}</span><h3 className="mt-3 font-serif text-xl text-[#fff8e8]">{god}</h3><p className="mt-3 text-sm leading-6 text-[#c4c9cd]">{state}</p><p className="mt-4 text-sm leading-6 text-[#f0d88c]">{quote}</p></article>)}</div>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          {['10 個冥想引導音頻','《古埃及十神：身心靈導航之書》電子書','永久會員收聽'].map((title, i) => <article key={title} className="rounded-2xl border border-[#c9a75b]/25 bg-[#111827] p-7"><span className="text-3xl text-[#d8bb78]">0{i + 1}</span><h2 className="mt-5 font-serif text-2xl text-[#fff8e8]">{title}</h2><p className="mt-4 leading-7 text-[#c4c9cd]">{i === 0 ? '每位神都有專屬引導，從呼吸與身體感受，進入那位神的能量與象徵。每支約 10 分鐘。' : i === 1 ? '十章神話與日常練習，加上情境選神指南，不知道今天要聽哪一支時，也知道從哪裡開始。' : '購買後登入會員即可隨時收聽，不限次數。'}</p></article>)}
        </section>

        <section className="mx-auto max-w-3xl text-center"><h2 className="font-serif text-3xl text-[#fff8e8]">每天一支音頻 ＋ 一章電子書</h2><p className="mt-5 leading-8 text-[#c4c9cd]">十天走完十位神。只有三分鐘時，一手放胸口、一手放肚子，問自己：「此刻我的身體，最想要什麼？」第一個浮現的字，就是你今天的入口。</p><a href={meditationUrl} className="mt-7 inline-flex text-[#f0d88c] underline underline-offset-4">回到冥想頁試聽 →</a></section>

        <section id="pricing" className="rounded-3xl border border-[#d8bb78]/40 bg-[linear-gradient(135deg,#211b16,#111827)] p-8 text-center sm:p-12"><p className="text-xs tracking-[.3em] text-[#d8bb78]">FULL JOURNEY</p><h2 className="mt-4 font-serif text-3xl text-[#fff8e8]">古埃及十神冥想完整版</h2><a href={paymentUrl} className="mt-8 inline-flex rounded-xl bg-[#d8bb78] px-8 py-4 font-semibold text-[#101723]">立即解鎖完整版</a><p className="mx-auto mt-6 max-w-xl text-sm leading-6 text-[#a9a69c]">音頻與練習是日常陪伴，不能取代醫療或心理協助。開車、騎車或需要專心時請勿聆聽。</p></section>

        <section className="mx-auto max-w-3xl"><h2 className="text-center font-serif text-3xl text-[#fff8e8]">常見問題</h2><div className="mt-8 space-y-3">{[['我完全沒有冥想經驗，可以聽嗎？','可以。每支音頻都從呼吸與身體放鬆開始。'],['一定要相信古埃及神明嗎？','不需要。神祇在這裡是象徵與鏡子，也可以單純當作一段靜心時光。'],['一天可以聽幾支？','建議一天一支，給自己時間感受；當天只需要某一位神時，聽一支就夠了。'],['音頻可以重複聽嗎？','可以，購買後登入會員，不限次數收聽。']].map(([q,a]) => <details key={q} className="rounded-xl border border-[#c9a75b]/20 bg-[#111827]/80"><summary className="cursor-pointer px-5 py-4 text-[#fff8e8]">{q}</summary><p className="border-t border-[#c9a75b]/15 px-5 py-4 leading-7 text-[#c4c9cd]">{a}</p></details>)}</div></section>
      </div>
    </main>
  );
}
