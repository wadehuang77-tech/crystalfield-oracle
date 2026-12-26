import { useState } from 'react';
import { API_BASE } from './api';

const plans: Array<[string, string, number, string]> = [
  ['free', '免費會員', 0, '免費體驗：每月可生成 1 次，每篇冥想文限 300 字以內'],
  ['meditation_general_299', '一般會員', 299, '每月 10 次客製化生成，平均約 600 字元／篇，包含語音與收藏'],
  ['meditation_premium_599', '高級會員', 599, '每月 20 次客製化生成，平均約 800 字元／篇，包含語音與收藏'],
  ['meditation_vip_799', 'VIP 會員', 799, '每月 40 次公平使用上限，平均約 1,000 字元／篇，包含語音與收藏'],
];

export default function MembershipPage() {
  const [busy, setBusy] = useState('');
  const pay = async (code: string) => {
    if (code === 'free') return;
    setBusy(code);
    try {
      const response = await fetch(`${API_BASE}/api/checkout/create-order`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ spread_id: code, return_to: '/ai-meditation/membership' }) });
      const result = await response.json();
      if (!response.ok || !result.ecpay) throw Error(result.error || '付款失敗');
      const form = document.createElement('form'); form.method = 'POST'; form.action = result.ecpay.endpoint;
      Object.entries(result.ecpay.fields).forEach(([key, value]) => { const input = document.createElement('input'); input.type = 'hidden'; input.name = key; input.value = String(value); form.appendChild(input); });
      document.body.appendChild(form); form.submit();
    } catch (error) { alert(error instanceof Error ? error.message : '付款失敗'); setBusy(''); }
  };
  return <main className="sanctuary-page"><section className="library-heading"><p className="sanctuary-kicker">心境訂製所｜會員方案</p><h1>為自己保留一段安靜的時間。</h1><p>免費會員可先體驗每月 1 次客製冥想，每篇冥想文限 300 字以內；訂閱後解鎖更多客製次數。</p></section><section className="library-grid">{plans.map(([code, name, price, desc]) => <article className="library-item" key={code}><small>{code === 'free' ? '免費體驗' : code === 'meditation_vip_799' ? '最完整方案' : '每月訂閱'}</small><h2>{name}</h2><strong>NT${price}／月</strong><p>{desc}</p><button className="sanctuary-cta" disabled={busy === code || code === 'free'} onClick={() => void pay(code)}>{busy === code ? '前往付款…' : code === 'free' ? '目前方案' : '選擇方案 →'}</button></article>)}</section></main>;
}
