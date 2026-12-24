import {useEffect} from 'react'; import { MAIN_LOGIN_URL } from './mainAuth';
export default function ForgotPasswordPage(){useEffect(()=>{window.location.replace(MAIN_LOGIN_URL);},[]);return <main className="sanctuary-page"><section className="library-heading"><p className="sanctuary-kicker">會員帳戶</p><h1>正在前往主站登入</h1><p>登入、註冊與密碼管理統一由晶域心語主站處理。</p></section></main>}
