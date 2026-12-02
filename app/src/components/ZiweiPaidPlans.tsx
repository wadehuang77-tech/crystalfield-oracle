const plans = [
  ['本命深解', '事業與財富藍圖、感情與親密關係', 'NT$399'],
  ['十年大限深解', '所選十年大限的發展方向與行動', 'NT$499'],
  ['年度流年攻略', '指定年份的 12 個流月章節', 'NT$399'],
  ['紫微全套', '本命兩篇、指定大限與指定流年', 'NT$999'],
] as const;

export default function ZiweiPaidPlans() {
  return <section className="mx-auto mt-8 max-w-6xl rounded-3xl border border-amber-300/20 bg-amber-950/20 p-5 text-white sm:p-8" aria-labelledby="ziwei-paid-plans-title">
    <h2 id="ziwei-paid-plans-title" className="text-2xl text-amber-100">紫微斗數深度報告</h2>
    <p className="mt-2 text-sm text-purple-100/70">完成免費排盤後，可先查看方案範圍；正式結帳目前尚未開放。</p>
    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{plans.map(([title, detail, price]) => <article key={title} className="rounded-2xl border border-white/10 bg-white/5 p-4"><h3 className="text-lg text-amber-100">{title}</h3><p className="mt-2 min-h-12 text-sm text-purple-100/70">{detail}</p><p className="mt-4 text-xl font-semibold">{price}</p><button type="button" disabled className="mt-4 w-full cursor-not-allowed rounded-xl border border-white/15 px-3 py-2 text-sm text-white/50">尚未開放</button></article>)}</div>
  </section>;
}
