import { Link } from 'react-router-dom';
import { chakraSeo } from '../lib/chakraSeo';

export default function ChakraSeoContent() {
  return (
    <section className="mx-auto mt-10 max-w-3xl space-y-6 rounded-3xl border border-violet-200/15 bg-[#111426] p-6 text-violet-100/85 sm:p-8">
      <div>
        <h2 className="text-2xl text-amber-50">什麼是脈輪測驗？</h2>
        <p className="mt-3 leading-7">這是一份 7 題生活情境測驗，從安全感、情感、行動、關係、表達、洞察與內在平靜等面向，協助你整理當下最需要關注的能量中心。內容定位為自我覺察，不是醫療、心理診斷，也不保證改變運勢。</p>
      </div>
      <div>
        <h2 className="text-2xl text-amber-50">七大脈輪簡介</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {chakraSeo.chakras.map(([name, text]) => <div key={name}><h3 className="text-lg text-amber-100">{name}</h3><p className="mt-1 leading-6">{text}</p></div>)}
        </div>
      </div>
      <div>
        <h2 className="text-2xl text-amber-50">測驗流程與結果閱讀</h2>
        <p className="mt-3 leading-7">依序回答 7 題，每題選擇最接近當下狀態的程度。完成後，系統會顯示目前最需要平衡與次要平衡的脈輪，並提供日常自我照顧方向；登入後可查看完整結果。</p>
      </div>
      <div>
        <h2 className="text-2xl text-amber-50">適合哪些自我探索情境？</h2>
        <p className="mt-3 leading-7">當你想整理近期的情緒、關係、溝通、專注力或生活節奏時，可以把脈輪測驗當作一個溫和的觀察入口。結果請和實際生活感受一起參考。</p>
      </div>
      <div>
        <h2 className="text-2xl text-amber-50">常見問題</h2>
        <div className="mt-3 space-y-3">{chakraSeo.faq.map(([question, answer]) => <details key={question} className="rounded-xl border border-white/10 p-4"><summary className="cursor-pointer text-amber-100">{question}</summary><p className="mt-2 leading-6">{answer}</p></details>)}</div>
      </div>
      <nav aria-label="脈輪相關探索" className="flex flex-wrap gap-4 text-amber-200 underline underline-offset-4">
        <Link to="/numerology">探索生命靈數</Link><Link to="/meditation">體驗冥想</Link><Link to="/custom-bracelet">客製水晶手鍊</Link>
      </nav>
    </section>
  );
}
