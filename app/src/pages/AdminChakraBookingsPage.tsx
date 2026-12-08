import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE } from '../lib/api';

type Booking = { id: string; name: string; contact: string; preferred_time: string; note: string; primary_chakra: string; secondary_chakra: string; created_at: string };
export default function AdminChakraBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]); const [message, setMessage] = useState('載入中…');
  useEffect(() => { fetch(`${API_BASE}/api/admin/chakra-bookings`, { credentials: 'include' }).then(async response => { if (!response.ok) throw new Error('目前帳號沒有管理員權限'); const data = await response.json() as { bookings: Booking[] }; setBookings(data.bookings || []); setMessage(''); }).catch(error => setMessage(error instanceof Error ? error.message : '載入失敗')); }, []);
  return <main className="min-h-screen bg-slate-950 px-4 py-10 text-blue-100"><div className="mx-auto max-w-6xl"><Link to="/admin" className="text-blue-300">← 返回管理後台</Link><h1 className="mt-5 text-3xl font-serif">預約項目</h1>{message && <p className="mt-5 rounded-xl border border-amber-300/30 p-4 text-amber-100">{message}</p>}<div className="mt-6 space-y-4">{bookings.map(booking => <article key={booking.id} className="rounded-2xl border border-blue-500/20 bg-slate-900 p-5"><div className="flex flex-wrap justify-between gap-2"><h2 className="text-xl text-amber-100">{booking.name}</h2><span className="text-sm text-blue-200/60">{booking.created_at}</span></div><p className="mt-2">項目：{booking.primary_chakra === '客製手鍊' ? '客製水晶手鍊諮詢' : '脈輪光體淨化'}</p><p>聯絡方式：{booking.contact}</p><p>方便時段：{booking.preferred_time}</p><p>主要／次要：{booking.primary_chakra}／{booking.secondary_chakra}</p>{booking.note && <p className="mt-2 whitespace-pre-wrap text-blue-200/80">補充：{booking.note}</p>}</article>)}{!message && bookings.length === 0 && <p className="text-blue-200/60">目前沒有預約。</p>}</div></div></main>;
}
