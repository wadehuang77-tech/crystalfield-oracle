import { Link } from 'react-router-dom';

const chakraColors = ['#ef4444', '#f97316', '#facc15', '#4ade80', '#38bdf8', '#818cf8', '#e9d5ff'];

export default function ChakraHomeCard() {
  return <section className="mx-auto mt-8 max-w-6xl px-6" aria-labelledby="chakra-entry-title">
    <div className="relative overflow-hidden rounded-3xl border border-violet-300/25 bg-[radial-gradient(circle_at_10%_15%,rgba(139,92,246,.24),transparent_32%),linear-gradient(135deg,#160c2d,#0b1128)] p-6 shadow-[0_18px_60px_rgba(76,29,149,.24)] transition duration-500 hover:-translate-y-1 hover:border-cyan-200/70 hover:shadow-[0_0_34px_rgba(56,189,248,.28),0_20px_60px_rgba(76,29,149,.35)] sm:p-8">
      <div className="pointer-events-none absolute right-8 top-7 flex gap-2 opacity-75" aria-hidden="true">{chakraColors.map(color => <span key={color} className="h-3 w-3 rounded-full shadow-[0_0_14px_currentColor]" style={{ backgroundColor: color, color }} />)}</div>
      <p className="text-xs font-medium tracking-[.24em] text-amber-200/80">30 秒覺察・當下狀態</p>
      <h2 id="chakra-entry-title" className="mt-3 font-serif text-3xl text-amber-50 sm:text-4xl">脈輪能量檢測</h2>
      <p className="mt-3 max-w-3xl leading-7 text-violet-100/80">透過 7 道日常情境覺察，找出目前最需要平衡的能量中心，並獲得專屬水晶手鍊配方建議。</p>
      <div className="mt-6 flex flex-wrap items-center gap-4"><Link to="/chakra-test" className="inline-flex min-h-12 items-center rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-6 py-3 font-semibold text-white shadow-[0_8px_28px_rgba(139,92,246,.3)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-amber-200">開始脈輪檢測 →</Link><Link to="/custom-bracelet" className="text-sm text-amber-100/80 underline decoration-amber-200/40 underline-offset-4 hover:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-200">前往客製手鍊訂製</Link></div>
    </div>
  </section>;
}
