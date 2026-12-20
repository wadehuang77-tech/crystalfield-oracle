import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { authUrlFor } from "../lib/authLocale";
import {
  CHAKRA_DETAILED_DESCRIPTIONS,
  CHAKRA_LEGACY_PROMPTS,
  CHAKRA_PROFILES,
  CHAKRA_QUESTIONS,
  type ChakraKey,
} from "../lib/chakraData";
import ChakraPurificationBooking from "./ChakraPurificationBooking";
import ChakraSeoContent from "./ChakraSeoContent";

export default function ChakraAssessment() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [answers, setAnswers] = useState<number[]>(() => {
    if (typeof sessionStorage === "undefined") return Array(7).fill(0);
    try {
      const raw = sessionStorage.getItem("chakra_answers");
      return raw ? JSON.parse(raw) : Array(7).fill(0);
    } catch {
      return Array(7).fill(0);
    }
  });
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [showBooking, setShowBooking] = useState(false);
  const [questions] = useState(() =>
    CHAKRA_QUESTIONS.map((q) =>
      Math.random() < 0.5 && CHAKRA_LEGACY_PROMPTS[q.chakra]
        ? {
            ...q,
            question: CHAKRA_LEGACY_PROMPTS[q.chakra] as string,
            subtitle: `${q.subtitle}（經典題）`,
          }
        : q,
    ),
  );
  useEffect(() => {
    if (
      !loading &&
      user &&
      typeof sessionStorage !== "undefined" && sessionStorage.getItem("chakra_pending_result") === "1"
    ) {
      sessionStorage.removeItem("chakra_pending_result");
      setDone(true);
    }
  }, [loading, user]);
  const ranking = useMemo(
    () =>
      questions
        .map((q, i) => ({ ...q, score: answers[i] }))
        .sort((a, b) => b.score - a.score),
    [answers, questions],
  );
  const primary = ranking[0];
  const secondary = ranking[1];
  const profile = primary
    ? CHAKRA_PROFILES[primary.chakra as ChakraKey]
    : undefined;
  const secondaryProfile = secondary
    ? CHAKRA_PROFILES[secondary.chakra as ChakraKey]
    : undefined;
  const finish = () => {
    sessionStorage.setItem("chakra_answers", JSON.stringify(answers));
    if (user) setDone(true);
    else {
      sessionStorage.setItem("chakra_pending_result", "1");
      const loginUrl = authUrlFor(
        location.pathname,
        "login",
        `${location.pathname}${location.search}`,
      );
      window.location.href = loginUrl;
    }
  };
  const bookingPrimary = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(
    "chakra_booking_primary",
  ) as ChakraKey | null : null;
  const bookingSecondary = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(
    "chakra_booking_secondary",
  ) as ChakraKey | null : null;
  if (
    location.search.includes("booking=1") &&
    bookingPrimary &&
    bookingSecondary
  )
    return (
      <main className="min-h-screen bg-[#0a0b1a] px-4 py-12 text-[#f7eddf]">
        <div className="mx-auto max-w-3xl">
          <ChakraPurificationBooking
            primary={bookingPrimary}
            secondary={bookingSecondary}
            onBack={() => {
              window.location.href = "/oracle/energies";
            }}
          />
        </div>
      </main>
    );
  if (showBooking && profile && secondaryProfile)
    return (
      <main className="min-h-screen bg-[#0a0b1a] px-4 py-12 text-[#f7eddf]">
        <div className="mx-auto max-w-3xl">
          <ChakraPurificationBooking
            primary={profile.name as ChakraKey}
            secondary={secondaryProfile.name as ChakraKey}
            onBack={() => setShowBooking(false)}
          />
        </div>
      </main>
    );
  if (done && primary && secondary && profile && secondaryProfile)
    return (
      <main className="min-h-screen bg-[#0a0b1a] px-4 py-12 text-[#f7eddf]">
        <div className="mx-auto max-w-3xl space-y-6">
          <h1 className="text-center font-serif text-4xl text-amber-50">
            脈輪能量檢測結果
          </h1>
          <section className="rounded-3xl border border-amber-200/25 bg-gradient-to-br from-[#211533] to-[#10182b] p-7">
            <p className="text-xl font-semibold text-amber-200/90 sm:text-2xl">
              目前最需要平衡：{profile.name}
            </p>
            <p className="mt-4 leading-7 text-violet-100/85">
              {CHAKRA_DETAILED_DESCRIPTIONS[primary.chakra as ChakraKey]}
            </p>
            <p className="mt-6 text-xl font-semibold text-amber-200/90 sm:text-2xl">
              次要平衡：{secondaryProfile.name}
            </p>
            <p className="mt-4 leading-7 text-violet-100/85">
              {CHAKRA_DETAILED_DESCRIPTIONS[secondary.chakra as ChakraKey]}
            </p>
            <button
              type="button"
              onClick={() => setShowBooking(true)}
              className="mt-6 rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-6 py-3 font-semibold"
            >
              脈輪光體淨化
            </button>
          </section>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-7">
            <h2 className="text-2xl text-amber-50">
              {profile.recipe.recipeName}
            </h2>
            <div className="mt-5 space-y-3 leading-7 text-violet-100/85">
              <p>
                <strong className="text-amber-200">主石：</strong>
                {profile.recipe.mainStone.name}（{profile.recipe.mainStone.role}
                ）— {profile.recipe.mainStone.reason}
              </p>
              <p>
                <strong className="text-amber-200">輔石：</strong>
                {profile.recipe.supportStone.name}（
                {profile.recipe.supportStone.role}）—{" "}
                {profile.recipe.supportStone.reason}
              </p>
              <p>
                <strong className="text-amber-200">調和／放大石：</strong>
                {profile.recipe.bridgeStone.name}（
                {profile.recipe.bridgeStone.role}）
              </p>
              <p>
                <strong className="text-amber-200">佩戴建議：</strong>
                {profile.recipe.wearingTip}
              </p>
              <p>
                <strong className="text-amber-200">淨化提醒：</strong>
                {profile.recipe.cleansingTip}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/numerology"
                className="rounded-full bg-violet-500/80 px-5 py-3 font-semibold"
              >
                前往生命靈數排盤
              </Link>
              <Link
                to="/custom-bracelet"
                className="rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-5 py-3 font-semibold"
              >
                前往客製手鍊訂製
              </Link>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setAnswers(Array(7).fill(0));
              setStep(0);
              setDone(false);
            }}
            className="rounded-full border border-white/15 px-5 py-3 text-sm"
          >
            重新測驗
          </button>
        </div>
      </main>
    );
  const question = questions[step];
  return (
    <main className="min-h-screen bg-[#0a0b1a] px-4 py-12 text-[#f7eddf]">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-8 text-center font-serif text-4xl text-amber-50">
          脈輪能量檢測
        </h1>
        <section className="rounded-3xl border border-violet-300/20 bg-gradient-to-br from-[#19122e] to-[#0d1528] p-6 sm:p-10">
          <div className="mb-8 flex justify-between text-sm text-violet-100/70">
            <span>
              第 {step + 1}／7 題 · {question.chakraLabel}
            </span>
            <span>{Math.round(((step + 1) / 7) * 100)}%</span>
          </div>
          <p className="text-sm text-amber-200/80">{question.subtitle}</p>
          <h2 className="mt-3 text-2xl leading-relaxed">{question.question}</h2>
          <div className="mt-8 grid gap-3">
            {question.options.map((option) => (
              <button
                type="button"
                key={option.score}
                onClick={() =>
                  setAnswers((previous) =>
                    previous.map((value, i) =>
                      i === step ? option.score : value,
                    ),
                  )
                }
                className={`rounded-2xl border p-4 text-left ${answers[step] === option.score ? "border-amber-200 bg-amber-300/15" : "border-white/10 bg-white/5"}`}
              >
                <span className="mr-3 text-amber-200">{option.score}</span>
                {option.label}
              </button>
            ))}
          </div>
          <div className="mt-8 flex justify-between gap-3">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((value) => value - 1)}
              className="rounded-full border border-white/15 px-5 py-3 disabled:opacity-30"
            >
              上一題
            </button>
            <button
              type="button"
              disabled={!answers[step]}
              onClick={() =>
                step === 6 ? finish() : setStep((value) => value + 1)
              }
              className="rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-6 py-3 font-semibold"
            >
              {step === 6
                ? user
                  ? "查看檢測結果"
                  : "登入後查看檢測結果"
                : "下一題 →"}
            </button>
          </div>
          {step === 6 && !user && (
            <p className="mt-4 text-center text-sm text-amber-100/75">
              請先登入或使用 Google 帳號登入，完成後即可查看結果。
            </p>
          )}
        </section>
        <ChakraSeoContent />
      </div>
    </main>
  );
}
