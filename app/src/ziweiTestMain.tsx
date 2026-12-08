import { useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ZiweiDoushuPage from './pages/ZiweiDoushuPage';
import ZiweiPaidPlans from './components/ZiweiPaidPlans';
import CheckoutReturnPage from './pages/CheckoutReturnPage';
import './index.css';

function Member() {
  const [message, setMessage] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const action = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
    const response = await fetch('/api/auth/' + action, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const result = await response.json();
    if (response.ok) window.location.assign('/ziwei-doushu');
    else setMessage(result.error ?? '登入失敗');
  }
  return <form onSubmit={submit} className="space-y-3 bg-slate-900 p-5 text-white"><h2>Sandbox 一般會員註冊／登入</h2><label>姓名<input className="text-black" name="name" defaultValue="紫微測試會員" /></label><label>電話<input className="text-black" name="phone" defaultValue="0900000000" /></label><label>Email<input className="text-black" name="email" type="email" required /></label><label>密碼<input className="text-black" name="password" type="password" required /></label><button name="action" value="signup">註冊測試會員</button><button name="action" value="signin">登入</button><p role="alert">{message}</p></form>;
}
createRoot(document.getElementById('root')!).render(<BrowserRouter><div className="bg-amber-300 p-3 text-black">綠界 Sandbox｜僅測試資料與測試卡</div><Routes><Route path="/ziwei-doushu" element={<><Member /><ZiweiDoushuPage /><ZiweiPaidPlans /></>} /><Route path="/checkout/return" element={<CheckoutReturnPage />} /><Route path="*" element={<Navigate to="/ziwei-doushu" replace />} /></Routes></BrowserRouter>);
