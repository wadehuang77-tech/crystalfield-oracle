import { useEffect, useState } from 'react';
import { API_BASE } from '../lib/api';

type Member = { user_id: string; email: string; tier: 'free' | 'general' | 'premium' | 'vip'; generation_count: number; usage_month?: string };
const labels = { free: '免費體驗（每月 1 次）', general: '一般會員（每月 10 次）', premium: '高級會員（每月 20 次）', vip: 'VIP 會員（每月 40 次）' };

export default function AdminMeditationMembersPage() {
  const [members, setMembers] = useState<Member[]>([]); const [message, setMessage] = useState('');
  const load = async () => { const r = await fetch(`${API_BASE}/api/admin/meditation/members`, { credentials: 'include', cache: 'no-store' }); const v = await r.json(); if (!r.ok) throw Error(v.error || '會員資料載入失敗'); setMembers(v.members || []); };
  useEffect(() => { void load().catch(e => setMessage(e.message)); }, []);
  const changeTier = async (userId: string, tier: Member['tier']) => { const r = await fetch(`${API_BASE}/api/admin/meditation/members`, { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId, tier }) }); setMessage(r.ok ? '會員等級已更新' : '更新失敗'); if (r.ok) setMembers(v => v.map(m => m.user_id === userId ? { ...m, tier } : m)); };
  return <main className="min-h-screen bg-slate-950 px-4 py-10 text-white"><div className="mx-auto max-w-6xl"><h1 className="mb-2 text-3xl font-semibold">心境訂製所｜會員管理</h1><p className="mb-6 text-slate-300">管理四級會員與本月客製冥想使用量。</p>{message && <p className="mb-4 rounded bg-white/10 p-3">{message}</p>}<div className="grid gap-4">{members.map(member => <section key={member.user_id} className="rounded-2xl border border-white/15 bg-white/5 p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-lg">{member.email}</h2><p className="text-xs text-slate-400">{member.user_id} · 本月已生成 {member.generation_count} 次</p></div><select className="rounded bg-slate-900 p-2" value={member.tier} onChange={e => void changeTier(member.user_id, e.target.value as Member['tier'])}>{Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div></section>)}</div></div></main>;
}
