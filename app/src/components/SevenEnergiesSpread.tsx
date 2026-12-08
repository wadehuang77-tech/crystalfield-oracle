import { useState } from "react";
import { Link } from "react-router-dom";
import {
  SEVEN_ENERGIES_DECK,
  type EnergyCard,
} from "../data/sevenEnergiesDeck";
import ChakraGuideBanner from "./ChakraGuideBanner";
import { MembershipGate } from "./MembershipGate";
import { useAuth } from "../contexts/AuthContext";
import { chakraEnergyApi } from "../lib/api";
import { authUrlFor } from "../lib/authLocale";
const positions = [
  { key: "root", name: "海底輪" },
  { key: "sacral", name: "臍輪" },
  { key: "solar", name: "太陽神經叢" },
  { key: "heart", name: "心輪" },
  { key: "throat", name: "喉輪" },
  { key: "third_eye", name: "眉心輪" },
  { key: "crown", name: "頂輪" },
];
const shuffle = (items: EnergyCard[]) =>
  [...items].sort(() => Math.random() - 0.5);
export default function SevenEnergiesSpread() {
  const [cards, setCards] = useState<(EnergyCard | null)[]>(
    Array(7).fill(null),
  );
  const [drawn, setDrawn] = useState(false);
  const [showMembershipGate, setShowMembershipGate] = useState(false);
  const { user } = useAuth();
  const draw = () => {
    if (drawn) return;
    void chakraEnergyApi
      .draw(crypto.randomUUID())
      .then(() => {
        setCards(shuffle(SEVEN_ENERGIES_DECK).slice(0, 7));
        setDrawn(true);
      })
      .catch(() => setShowMembershipGate(true));
  };
  const reset = () => {
    setCards(Array(7).fill(null));
    setDrawn(false);
  };
  const counts = cards
    .filter(Boolean)
    .reduce<Record<string, number>>((a, c) => {
      a[c!.energyLabel] = (a[c!.energyLabel] || 0) + 1;
      return a;
    }, {});
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const ranked = Object.entries(
    cards.filter(Boolean).reduce<Record<string, number>>((a, c) => {
      a[c!.key] = (a[c!.key] || 0) + 1;
      return a;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const balanceNames: Record<string, string> = {
    root: "海底輪",
    sacral: "臍輪",
    solar: "太陽神經叢",
    heart: "心輪",
    throat: "喉輪",
    third_eye: "眉心輪",
    crown: "頂輪",
  };
  const balanceAdvice: Record<string, string> = {
    root: "透過規律作息、接觸大地與整理生活資源，重新建立安全感。",
    sacral: "允許情緒流動，安排創作與愉悅時間，同時練習清楚表達親密界線。",
    solar: "從一個可完成的決定開始，收回主導權，讓行動與自我價值重新連線。",
    heart: "先接住自己的感受，再練習接受支持與溫柔地修復關係。",
    throat: "把需求說成清楚而尊重的句子，練習傾聽，也保留自己的界線。",
    third_eye: "減少資訊雜訊，透過安靜與書寫分辨直覺、事實與過度擔心。",
    crown: "保留靜心與呼吸的空間，放下無法控制的事，讓信任落回日常行動。",
  };
  return (
    <>
      <MembershipGate
        isOpen={showMembershipGate}
        onClose={() => setShowMembershipGate(false)}
        resumePath="/oracle/energies"
      />
      <main className="min-h-screen bg-[#0a0b1a] px-4 py-12 text-[#f7eddf]">
        <ChakraGuideBanner />
        <div className="mx-auto max-w-5xl">
          <header className="text-center">
            <p className="text-xs tracking-[.3em] text-amber-200/70">
              SEVEN ENERGIES ORACLE
            </p>
            <h1 className="mt-3 font-serif text-4xl text-amber-50">
              脈輪神諭卡・七脈輪全身掃描牌陣
            </h1>
            <p className="mt-3 text-violet-100/75">
              53 張完整版｜一次洗牌，依序抽出海底輪到頂輪
            </p>
          </header>
          <div className="mt-8 grid gap-4 md:grid-cols-7">
            {positions.map((position, index) => {
              const card = cards[index];
              const same = card?.key === position.key;
              return (
                <article
                  key={position.key}
                  className="rounded-2xl border border-violet-200/15 bg-gradient-to-br from-[#19122e] to-[#0d1528] p-5"
                >
                  <p className="text-sm text-amber-200">
                    第 {index + 1} 張・{position.name}位置
                  </p>
                  {card ? (
                    <>
                      <h2 className="mt-3 text-xl text-amber-50">
                        {card.nameZh} · {card.nameEn}
                      </h2>
                      <p className="mt-2 text-sm text-violet-100/70">
                        {card.energyLabel}／{card.chakra}
                      </p>
                      <div className="mt-4 space-y-3 text-sm leading-6">
                        <div className="rounded-xl border border-amber-200/15 bg-amber-200/5 p-3">
                          <p className="font-semibold text-amber-100">
                            能量狀態定調｜{card.energyStatus}
                          </p>
                          <p className="mt-1 text-violet-100/80">
                            {card.meaning.slice(0, 50)}
                            {card.meaning.length > 50 ? "…" : ""}
                          </p>
                        </div>
                        {user ? <div className="rounded-xl border border-violet-200/15 bg-violet-200/5 p-3">
                          <p className="font-semibold text-violet-100">
                            脈輪當下訊息
                          </p>
                          <p className="mt-1 text-violet-100/80">
                            {card.chakraMessage}
                          </p>
                        </div> : <div className="rounded-xl border border-amber-200/20 bg-amber-200/5 p-3 text-amber-100/85">登入後查看完整脈輪訊息與色光判讀（100%）</div>}
                      </div>
                      {user && <p className="mt-3 text-sm text-emerald-200">
                        {same
                          ? `同頻聚焦：${card.chakra}能量集中，放大此位置課題。`
                          : `跨能量牽動：${card.energyLabel}正影響${position.name}，提醒你從${card.chakra}的角度調整。`}
                      </p>}
                    </>
                  ) : (
                    <p className="mt-5 text-violet-100/50">尚未抽牌</p>
                  )}
                </article>
              );
            })}
          </div>
          <div className="mt-7 flex justify-center gap-3">
            <button
              type="button"
              onClick={draw}
              disabled={drawn}
              className="rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-7 py-3 font-semibold disabled:opacity-40"
            >
              {drawn ? "已完成七張抽牌" : "洗牌並一次抽出七張"}
            </button>
            <button
              type="button"
              onClick={reset}
              className="rounded-full border border-white/15 px-6 py-3"
            >
              重新洗牌
            </button>
          </div>
          {drawn && (
            <section className="mt-8 rounded-3xl border border-amber-200/20 bg-[#211533] p-6">
              <h2 className="text-2xl text-amber-50">全身能量掃描摘要</h2>
              <p className="mt-3 leading-7">
                本次最高頻能量：{top?.[0]}（{top?.[1]}{" "}
                張）。請觀察同頻聚焦的位置，也留意跨能量牽動如何把不同層次的需求連在一起。
              </p>
              <div className="mt-5 rounded-2xl border border-violet-200/15 bg-white/5 p-5">
                <p className="text-lg font-semibold text-amber-100">
                  目前最需要平衡：{balanceNames[ranked[0]?.[0] || "root"]}
                </p>
                <p className="mt-2 text-lg font-semibold text-amber-100">
                  次要平衡：
                  {balanceNames[ranked[1]?.[0] || ranked[0]?.[0] || "sacral"]}
                </p>
                {user ? <p className="mt-4 leading-7 text-violet-100/85">
                  <strong>平衡建議：</strong>
                  {balanceAdvice[ranked[0]?.[0] || "root"]}{" "}
                  {balanceAdvice[ranked[1]?.[0] || ranked[0]?.[0] || "sacral"]}{" "}
                  建議先從每天一個可完成的小行動開始，連續觀察一週的身體感受、情緒變化與人際反應，再依實際狀態微調節奏；不必追求一次到位，穩定而溫柔的重複，才會讓兩個脈輪逐步恢復平衡。
                </p> : <div className="mt-4 rounded-xl border border-amber-200/20 bg-amber-200/5 p-4 text-amber-100/85">目前顯示 50% 掃描摘要。登入後即可查看完整 100% 平衡建議與療癒方向。</div>}
                <p className="mt-3 text-amber-100/90">
                  推薦韋德老師光體淨化療癒，協助你針對目前兩個脈輪進行更深入的能量調頻。
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                {!user && <a href={authUrlFor('/oracle/energies', 'login', '/oracle/energies')} className="rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-5 py-3 font-semibold">登入查看 100% 結果</a>}
                <Link
                  to="/chakra-test"
                  className="rounded-full bg-violet-500/80 px-5 py-3"
                >
                  專屬水晶手鍊配方
                </Link>
                <Link
                  to="/chakra-test?booking=1"
                  onClick={() => {
                    const primary = ranked[0]?.[0] || "root";
                    const secondary = ranked[1]?.[0] || primary;
                    sessionStorage.setItem("chakra_booking_primary", primary);
                    sessionStorage.setItem(
                      "chakra_booking_secondary",
                      secondary,
                    );
                  }}
                  className="rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-5 py-3"
                >
                  韋德老師光體淨化
                </Link>
              </div>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
