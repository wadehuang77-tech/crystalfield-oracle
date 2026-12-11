import { Link, useParams } from 'react-router-dom';
import { blogArticles } from '../data/blogArticles';

const registrationUrl = 'https://forms.gle/RwEKG1j8PyL41nzE9';

export default function BlogArticlePage() {
  const { slug } = useParams();
  const article = blogArticles.find((item) => item.slug === slug);
  if (!article) return <main className="min-h-screen bg-[#050816] px-5 py-20 text-slate-100"><div className="mx-auto max-w-3xl"><h1 className="text-3xl font-semibold">找不到這篇文章</h1><Link to="/blog" className="mt-6 inline-flex text-cyan-200 underline">返回部落格</Link></div></main>;
  return <main className="min-h-screen bg-[#050816] px-5 py-20 text-slate-100 sm:px-8"><article className="mx-auto max-w-3xl"><nav className="mb-8 text-sm text-slate-400"><Link to="/" className="underline underline-offset-4">首頁</Link><span className="mx-2">/</span><Link to="/blog" className="underline underline-offset-4">部落格</Link></nav><h1 className="text-4xl font-semibold leading-tight text-cyan-50 sm:text-5xl">{article.title}</h1><p className="mt-6 text-lg leading-8 text-slate-300">{article.description}</p><div className="mt-10 space-y-6 text-base leading-8 text-slate-200">{article.paragraphs.map((paragraph, index) => <p key={index}>{paragraph.map((segment, segmentIndex) => segment.href ? <Link key={segmentIndex} to={segment.href} className="text-cyan-200 underline underline-offset-4">{segment.text}</Link> : segment.text)}</p>)}<p>報名免費課，搶占 AI 做課先機：<a href={registrationUrl} target="_blank" rel="noopener noreferrer" className="text-fuchsia-200 underline underline-offset-4">立即報名免費課</a></p></div><aside className="mt-12 rounded-3xl border border-cyan-300/15 bg-slate-950/60 p-7"><h2 className="text-2xl font-semibold text-cyan-50">延伸學習</h2><p className="mt-3 leading-7 text-slate-300">想把內容做成產品，可以參考 <Link to="/course" className="text-cyan-200 underline">AI 做課班</Link>；想擴大內容曝光，可參考 <Link to="/short-video-course" className="text-fuchsia-200 underline">AI 短影音創作班</Link>。</p></aside><Link to="/blog" className="mt-8 inline-flex text-sm text-slate-300 underline underline-offset-4">返回部落格文章列表</Link></article></main>;
}
