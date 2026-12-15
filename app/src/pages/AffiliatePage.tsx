import { FormEvent, useEffect, useState } from 'react';
import { affiliateApi } from '../lib/api';

export default function AffiliatePage() {
  const [data, setData] = useState<any>(null);
  const [form, setForm] = useState({ display_name: '', contact_email: '', remittance_data: '', consent: false });
  const [message, setMessage] = useState('');
  const load = () => affiliateApi.me().then(setData).catch(() => setMessage('請先登入，或稍後再試。'));
  useEffect(() => { load(); }, []);
  async function submit(event: FormEvent) { event.preventDefault(); try { await affiliateApi.apply(form); setMessage('申請已送出，等待管理者審核。'); load(); } catch { setMessage('申請送出失敗。'); } }
  return <main style={{ maxWidth: 900, margin: '0 auto', padding: 32 }}>
    <h1>推薦分享分潤專區</h1><p>分潤比例：有效訂單實收金額的 30%。推薦內容請標示「合作分享」。</p>
    {data?.link && <section><h2>你的推薦連結</h2><input readOnly value={data.link} onFocus={e => e.currentTarget.select()} /><button onClick={() => navigator.clipboard.writeText(data.link)}>複製連結</button></section>}
    {!data?.application || data.application.status === 'rejected' ? <form onSubmit={submit}><h2>申請加入分潤</h2><input required placeholder="顯示名稱" value={form.display_name} onChange={e => setForm({ ...form, display_name: e.target.value })} /><input required type="email" placeholder="聯絡 Email" value={form.contact_email} onChange={e => setForm({ ...form, contact_email: e.target.value })} /><textarea required placeholder="匯款所需資料" value={form.remittance_data} onChange={e => setForm({ ...form, remittance_data: e.target.value })} /><label><input type="checkbox" checked={form.consent} onChange={e => setForm({ ...form, consent: e.target.checked })} required /> 同意分潤規則及個資告知</label><button type="submit">送出申請</button></form> : <p>目前狀態：{data.application.status}</p>}
    {message && <p>{message}</p>}<h2>分潤摘要</h2><pre>{JSON.stringify(data?.summary ?? {}, null, 2)}</pre>
  </main>;
}
