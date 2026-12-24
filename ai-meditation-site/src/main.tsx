import React from 'react'; import { createRoot } from 'react-dom/client'; import { BrowserRouter, Routes, Route } from 'react-router-dom'; import './index.css';
import AiMeditationPage from './AiMeditationPage'; import AiMeditationCreatePage from './AiMeditationCreatePage'; import AiMeditationSessionPage from './AiMeditationSessionPage'; import AiMeditationLibraryPage from './AiMeditationLibraryPage';
import AdminPage from './AdminPage'; import AdminMembersPage from './AdminMembersPage';
import MembershipPage from './MembershipPage';
import ResetPasswordPage from './ResetPasswordPage';
import ForgotPasswordPage from './ForgotPasswordPage';
fetch('/api/track',{method:'POST',credentials:'include'}).catch(()=>{});
createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><Routes><Route path="/" element={<AiMeditationPage/>}/><Route path="/ai-meditation" element={<AiMeditationPage/>}/><Route path="/ai-meditation/create" element={<AiMeditationCreatePage/>}/><Route path="/ai-meditation/library" element={<AiMeditationLibraryPage/>}/><Route path="/ai-meditation/session/:id" element={<AiMeditationSessionPage/>}/><Route path="/membership" element={<MembershipPage/>}/><Route path="/forgot-password" element={<ForgotPasswordPage/>}/><Route path="/reset-password" element={<ResetPasswordPage/>}/><Route path="/admin" element={<AdminPage/>}/><Route path="/admin/members" element={<AdminMembersPage/>}/></Routes></BrowserRouter></React.StrictMode>);
