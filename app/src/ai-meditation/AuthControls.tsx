import {useEffect,useState} from 'react';
import { MAIN_LOGIN_URL } from './mainAuth';
type Auth={authenticated:boolean;member?:{name?:string;email?:string}};
export default function AuthControls(){const[a,setA]=useState<Auth>({authenticated:false});useEffect(()=>{void fetch('/api/auth/me',{credentials:'include'}).then(r=>r.json()).then(setA).catch(()=>{});},[]);if(a.authenticated)return <span className="auth-control-group"><span>{a.member?.name||a.member?.email}</span><button className="auth-control-button" onClick={()=>{void fetch('/api/auth/logout',{method:'POST',credentials:'include'}).then(()=>location.reload())}}>登出</button></span>;return <a className="auth-control auth-trigger" href={MAIN_LOGIN_URL}>登入／註冊主站會員</a>}
