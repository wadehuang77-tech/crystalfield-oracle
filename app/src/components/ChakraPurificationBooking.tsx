import { useState } from 'react';
import type { ChakraKey } from '../lib/chakraData';
import { API_BASE } from '../lib/api';

interface Props { primary: ChakraKey; secondary: ChakraKey; onBack: () => void; }

export default function ChakraPurificationBooking({ primary, secondary, onBack }: Props) {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  return <section className="space-y-6 rounded-3xl border border-amber-200/25 bg-gradient-to-br from-[#211533] to-[#10182b] p-7">
    <button type="button" onClick={onBack} className="text-sm text-amber-200">← 返回檢測結果</button>
    <div><p className="text-sm tracking-widest text-amber-200/80">WEI-DE · HIGH FREQUENCY CRYSTAL THERAPY</p><h2 className="mt-3 text-3xl font-serif text-amber-50">韋德老師脈輪光體淨化</h2><p className="mt-4 leading-7 text-violet-100/80">韋德老師是高階水晶治療師，具備多年水晶能量療癒、光體調頻與脈輪平衡實務經驗，會依照你的當下狀態，透過水晶、聲音與引導式調頻，協助整理能量堵塞、恢復身心的流動與界線。</p></div>
    <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-white/5 p-4"><p className="text-sm text-violet-100/60">最需平衡</p><p className="mt-1 text-xl text-amber-100">{primary}</p></div><div className="rounded-2xl bg-white/5 p-4"><p className="text-sm text-violet-100/60">次要平衡</p><p className="mt-1 text-xl text-amber-100">{secondary}</p></div></div>
    {submitted ? <div className="rounded-2xl border border-emerald-300/30 bg-emerald-300/10 p-5 text-emerald-100">預約需求已收到，老師會依你留下的聯絡方式與方便時段回覆確認。</div> : <form onSubmit={async event => { event.preventDefault(); setError(''); const form = new FormData(event.currentTarget); const response = await fetch(`${API_BASE}/api/chakra/bookings`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: form.get('name'), contact: form.get('contact'), preferredTime: form.get('time'), note: form.get('note'), primaryChakra: primary, secondaryChakra: secondary }) }); if (response.ok) setSubmitted(true); else { const body = await response.json().catch(() => ({})) as { error?: string }; setError(body.error || '送出失敗，請稍後再試。'); } }} className="grid gap-4"><input required name="name" placeholder="姓名" className="rounded-xl border border-white/10 bg-white/5 p-3 text-white placeholder:text-violet-100/50" /><input required name="contact" placeholder="聯絡方式／Email 或 LINE ID" className="rounded-xl border border-white/10 bg-white/5 p-3 text-white placeholder:text-violet-100/50" /><input required name="time" placeholder="方便時段，例如：平日晚間" className="rounded-xl border border-white/10 bg-white/5 p-3 text-white placeholder:text-violet-100/50" /><textarea name="note" placeholder="當下狀態補充（選填）" rows={4} className="rounded-xl border border-white/10 bg-white/5 p-3 text-white placeholder:text-violet-100/50" />{error && <p className="text-rose-200">{error}</p>}<button type="submit" className="rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-6 py-3 font-semibold">送出預約確認</button></form>}
  </section>;
}
