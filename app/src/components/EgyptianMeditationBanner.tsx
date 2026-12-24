import { Link } from 'react-router-dom';

export default function EgyptianMeditationBanner() {
  return (
    <section className="mx-auto mt-7 max-w-6xl px-6" aria-labelledby="egyptian-meditation-banner-title">
      <div className="relative overflow-hidden rounded-3xl border border-[#d8bb78]/40 bg-[radial-gradient(circle_at_12%_10%,rgba(216,187,120,.25),transparent_34%),linear-gradient(135deg,#382617,#171722_58%,#101827)] p-6 shadow-[0_18px_60px_rgba(120,78,28,.2)] transition duration-500 hover:-translate-y-1 hover:border-[#f0d88c]/80 hover:shadow-[0_0_34px_rgba(216,187,120,.3),0_20px_60px_rgba(120,78,28,.3)] sm:p-8">
        <div className="pointer-events-none absolute -right-8 -top-12 text-[9rem] leading-none text-[#d8bb78]/10" aria-hidden="true">𓂀</div>
        <p className="text-xs font-medium tracking-[.24em] text-[#f0d88c]">THE TEN SACRED GATES</p>
        <h2 id="egyptian-meditation-banner-title" className="mt-3 max-w-4xl font-serif text-2xl leading-tight text-[#fff8e8] sm:text-4xl">
          古埃及十神冥想完整版｜10 個引導音頻 ＋ 身心靈導航電子書
        </h2>
        <p className="mt-3 max-w-3xl leading-7 text-[#d8d1c4]">當你不知道自己怎麼了，先挑一位神，坐下來十分鐘。</p>
        <Link to="/egyptian-meditation" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#d8bb78] px-6 py-3 font-semibold text-[#101723] shadow-[0_8px_28px_rgba(216,187,120,.25)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-[#f0d88c]">
          了解完整版與立即解鎖 →
        </Link>
      </div>
    </section>
  );
}
