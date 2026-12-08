import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { API_BASE } from "../lib/api";

const plans = [
  {
    name: "入門引流款",
    title: "單維度・基礎調頻手鍊",
    price: "NT$1,680",
    detail: "針對脈輪或靈數擇一",
    specs: "6mm–8mm 天然水晶",
    services: ["出貨前大師級淨化與能量祝禱"],
    audience: "適合想先從一個主題開始探索的人",
  },
  {
    name: "核心主打款",
    title: "雙維度・先天補數 × 脈輪平衡定制手鍊",
    price: "NT$2,980",
    detail: "主石補脈輪＋輔石補靈數缺數",
    specs: "8mm–10mm 嚴選高品級水晶",
    services: ["個人生命靈數報告（PDF）", "出貨前大師級淨化與能量祝禱"],
    audience: "適合希望同時照顧先天數字與當下能量的人",
  },
  {
    name: "高階典藏款",
    title: "全方位顯化・高頻原礦定制＋一對一調頻版",
    price: "NT$4,800+",
    detail: "10mm+ 收藏級晶體，搭配白水晶碎石消磁碗",
    specs: "依個人需求挑選高頻原礦與收藏級晶體",
    services: [
      "個人生命靈數報告（PDF）",
      "專屬啟動冥想音檔（3 分鐘）",
      "出貨前大師級淨化與能量祝禱",
    ],
    audience: "適合想進行完整個人化規劃與一對一調頻的人",
  },
];

export default function CustomBraceletPage() {
  const [selectedPlan, setSelectedPlan] = useState<
    (typeof plans)[number] | null
  >(null);
  const [submitted, setSubmitted] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void fetch(`${API_BASE}/api/chakra/bookings`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.get("name"),
        contact: data.get("contact"),
        phone: data.get("phone"),
        preferredTime: data.get("time"),
        note: data.get("notes"),
        primaryChakra: "客製手鍊",
        secondaryChakra: "未指定",
        productPlan: selectedPlan?.title ?? "客製水晶手鍊諮詢",
      }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("送出失敗，請稍後再試。");
        setSubmitted(true);
      })
      .catch(() => window.alert("送出失敗，請稍後再試。"));
  };
  return (
    <main className="min-h-screen bg-[#080714] px-4 py-12 text-[#f7eddf]">
      <div className="mx-auto max-w-6xl">
        <Link to="/" className="text-sm text-violet-200/75 hover:text-white">
          ← 返回首頁
        </Link>
        <header className="mx-auto max-w-3xl py-12 text-center">
          <p className="text-xs tracking-[.3em] text-amber-200/75">
            CUSTOM CRYSTAL BRACELET
          </p>
          <h1 className="mt-4 font-serif text-4xl text-amber-50 sm:text-5xl">
            客製水晶手鍊訂製
          </h1>
          <p className="mt-5 leading-8 text-violet-100/75">
            從當下脈輪狀態與生命靈數出發，挑選適合你的天然水晶配置，讓每一條手鍊都成為日常的溫柔提醒。
          </p>
        </header>
        <div className="grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.title}
              className="flex flex-col rounded-3xl border border-violet-300/20 bg-gradient-to-b from-[#1b1230] to-[#0e1327] p-6 shadow-[0_18px_55px_rgba(76,29,149,.18)]"
            >
              <p className="text-sm tracking-widest text-amber-200/80">
                {plan.name}
              </p>
              <h2 className="mt-3 min-h-16 font-serif text-2xl text-amber-50">
                {plan.title}
              </h2>
              <p className="mt-5 text-3xl font-semibold text-amber-200">
                {plan.price}
              </p>
              <p className="mt-3 text-sm text-violet-100/75">{plan.detail}</p>
              <p className="mt-5 rounded-2xl bg-white/5 p-4 text-sm leading-6 text-violet-100/85">
                {plan.specs}
              </p>
              <ul className="mt-5 flex-1 space-y-3 text-sm leading-6 text-violet-100/85">
                {plan.services.map((service) => (
                  <li key={service}>✦ {service}</li>
                ))}
              </ul>
              <p className="mt-6 border-t border-white/10 pt-4 text-sm text-violet-100/65">
                {plan.audience}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedPlan(plan);
                  setSubmitted(false);
                }}
                className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-5 py-3 font-semibold text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-amber-200"
              >
                預約客製諮詢
              </button>
            </article>
          ))}
        </div>
        {selectedPlan && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-title"
          >
            <section className="w-full max-w-xl rounded-3xl border border-amber-200/30 bg-[#15122a] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-amber-200/80">
                    {selectedPlan.name}
                  </p>
                  <h2
                    id="booking-title"
                    className="mt-1 text-2xl text-amber-50"
                  >
                    預約客製諮詢
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="text-violet-200"
                  aria-label="關閉預約表單"
                >
                  ✕
                </button>
              </div>
              {submitted ? (
                <div className="mt-6 rounded-2xl bg-emerald-400/10 p-5 text-emerald-100">
                  已開啟預約信件草稿，請在郵件程式中確認送出。
                </div>
              ) : (
                <form className="mt-6 space-y-4" onSubmit={submit}>
                  <input
                    name="name"
                    required
                    placeholder="姓名"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-violet-200/60"
                  />
                  <input
                    name="contact"
                    required
                    placeholder="聯絡方式／Email 或 LINE ID"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-violet-200/60"
                  />
                  <input
                    name="phone"
                    type="tel"
                    required
                    placeholder="手機號碼"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-violet-200/60"
                  />
                  <input
                    name="time"
                    required
                    placeholder="方便時段，例如：平日晚上"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-violet-200/60"
                  />
                  <textarea
                    name="notes"
                    rows={4}
                    placeholder="想補充的需求（選填）"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-violet-200/60"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-amber-400 px-5 py-3 font-semibold text-white"
                  >
                    送出預約確認
                  </button>
                </form>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
