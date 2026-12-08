import { useState } from 'react';
import { Gem, Heart, DollarSign, Star, Zap, ChevronDown, ChevronUp, Lock } from 'lucide-react';
import type { NumerologyReport as Report, OracleCard } from '../../lib/numerology';
import EgyptianMeditationRecommendation from '../EgyptianMeditationRecommendation';
import { missingNumberData, lifePathCrystals } from '../../lib/numerology';
import CrystalBracelet from './CrystalBracelet';
import GridLines from './GridLines';
import OracleReading from './OracleReading';
import PersonalYearForecast from './PersonalYearForecast';
import type { PlanTier } from '../../hooks/usePremium';
import NumerologyShareButton from './NumerologyShare';
import { localizeGridLine, localizeMissingNumberData, localizeNumerologyReport } from '../../lib/numerologyDisplay';
import { halfText } from '../../lib/halfText';


interface Props {
  language: 'zh-Hant' | 'en';
  report: Report;
  oracleCard?: OracleCard | null;
  onReset: () => void;
  tier: PlanTier;
  onUpgrade: (required: PlanTier) => void;
  /** Visitors see about half of the life path and missing-number readings until they sign in. */
  fullFreeReading: boolean;
  onSignInForFullReading: () => void;


  forecastUnlocked: boolean;
  onForecastUnlock: () => void;
  oracleUnlocked: boolean;
  onOracleUnlock: () => void;
}

function FullReadingPrompt({ isEnglish, onSignIn }: { isEnglish: boolean; onSignIn: () => void }) {
  return (
    <div className="mt-4 rounded-2xl p-4 text-center" style={{ background: 'rgba(251,191,36,0.07)', border: '1px solid rgba(251,191,36,0.28)' }}>
      <p className="text-sm leading-relaxed" style={{ color: '#fde68a' }}>
        {isEnglish
          ? 'You are viewing about 50%. Sign in, or continue with Google, to see the full reading right away.'
          : '目前顯示約 50%，登入或使用 Google 帳號登入，立即看完整 100% 解讀。'}
      </p>
      <button type="button" onClick={onSignIn} className="mt-3 rounded-full px-5 py-2 text-sm font-semibold text-slate-950" style={{ background: '#fbbf24' }}>
        {isEnglish ? 'Sign in for the full reading' : '登入看完整解讀'}
      </button>
    </div>
  );
}

function StatCard({ icon, label, value, color, sectionKey, guidance }: { icon: React.ReactNode; label: string; value: string; color: string; sectionKey: string; guidance: string }) {
  return (
    <div
      className="rounded-2xl p-4 space-y-2 transition-all duration-300"
      style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
      }}
    >
      <div className="flex items-center gap-2" style={{ color }}>
        {icon}
        <span className="text-xs font-medium uppercase tracking-widest" style={{ color: 'rgba(196,181,253,0.5)' }}>{label}</span>
      </div>
      <p className="text-sm leading-relaxed" style={{ color: '#e9d5ff' }}>{value}</p>
      <NumerologyShareButton group="profile" sectionKey={sectionKey} sectionName={label} summary={value} guidance={guidance} />
    </div>
  );
}

function CrystalChip({ name, nameZh, hex, isEnglish }: { name: string; nameZh: string; hex: string; isEnglish: boolean }) {
  return (
    <div
      className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm"
      style={{
        background: 'rgba(255,255,255,0.06)',
        border: '1px solid rgba(255,255,255,0.10)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: hex, boxShadow: `0 0 8px ${hex}` }} />
      <span className="font-medium" style={{ color: '#e9d5ff' }}>{isEnglish ? name : nameZh}</span>
      {!isEnglish && <span className="text-xs" style={{ color: 'rgba(196,181,253,0.45)' }}>{name}</span>}
    </div>
  );
}

export default function NumerologyReport({ language, report, oracleCard, onReset, tier, onUpgrade, fullFreeReading, onSignInForFullReading, forecastUnlocked, onForecastUnlock, oracleUnlocked, onOracleUnlock }: Props) {
  const [expandedMissing, setExpandedMissing] = useState<number | null>(null);
  const isEnglish = language === 'en';
  const copy = (en: string, zh: string) => isEnglish ? en : zh;
  const displayReport = isEnglish ? localizeNumerologyReport(report) : report;
  const lifePathDescription = fullFreeReading ? displayReport.lifePathDescription : halfText(displayReport.lifePathDescription);

  const lpCrystals = (lifePathCrystals[report.lifePathNumber] || []).map((crystal) => isEnglish
    ? { ...crystal, nameZh: crystal.name, energy: 'A personal symbol for reflection.', chakra: 'Reflection' }
    : crystal);

  return (
    <div className="numerology-report w-full max-w-2xl mx-auto space-y-6">
      {/* Life Path Hero */}
      <div
        className="rounded-3xl p-6 md:p-8 text-center relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.025) 100%)',
          border: '1px solid rgba(255,255,255,0.10)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: '0 16px 48px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.08)',
        }}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(251,191,36,0.10) 0%, transparent 60%)' }}
        />
        <div className="relative">
          <p className="text-xs uppercase tracking-widest mb-2" style={{ color: 'rgba(251,191,36,0.55)' }}>{copy('LIFE PATH NUMBER', '生命靈數')}</p>
          <div className="relative inline-flex items-center justify-center mb-4" style={{ width: 120, height: 120 }}>
            <div
              className="absolute inset-0 rounded-full animate-breathe-ring"
              style={{
                background: `radial-gradient(circle, ${displayReport.chakraColor}28 0%, transparent 70%)`,
                boxShadow: `0 0 60px ${displayReport.chakraColor}35`,
              }}
            />
            <div
              className="absolute rounded-full animate-breathe-slow"
              style={{ width: 110, height: 110, border: `1px solid ${displayReport.chakraColor}38` }}
            />
            <div
              className="relative w-24 h-24 rounded-full flex items-center justify-center text-4xl font-serif font-bold text-obsidian-950 animate-breathe"
              style={{
                background: `radial-gradient(circle at 35% 30%, ${displayReport.chakraColor}, ${displayReport.chakraColor}bb)`,
                boxShadow: `0 0 40px ${displayReport.chakraColor}70, 0 0 80px ${displayReport.chakraColor}28, inset 0 1px 3px rgba(255,255,255,0.25)`,
              }}
            >
              {report.lifePathNumber}
            </div>
          </div>
          <h2 className="font-serif text-2xl text-gradient-gold mb-3">{displayReport.personality}</h2>
          <p className="text-sm leading-relaxed max-w-sm mx-auto" style={{ color: 'rgba(233,213,255,0.75)' }}>{lifePathDescription}</p>
          <NumerologyShareButton group="profile" sectionKey="life_path" sectionName={isEnglish ? 'Life Path' : '主命數'} summary={lifePathDescription} guidance={displayReport.soulLesson} />
          <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
            {lpCrystals.map(c => <CrystalChip key={c.nameZh} {...c} isEnglish={isEnglish} />)}
          </div>
          {!fullFreeReading && <FullReadingPrompt isEnglish={isEnglish} onSignIn={onSignInForFullReading} />}
        </div>
      </div>

      {/* Digit grid */}
      <div
        className="rounded-3xl p-6"
        style={{
          background: 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
          border: '1px solid rgba(255,255,255,0.09)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
        }}
      >
        <h3 className="text-xs uppercase tracking-widest mb-4" style={{ color: 'rgba(196,181,253,0.45)' }}>{copy('NUMEROLOGY GRID', '生命靈數方格')}</h3>
        <div className="grid grid-cols-9 gap-2 mb-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
            const count = displayReport.digits.filter(d => d === n).length;
            const missing = !displayReport.digits.includes(n);
            return (
              <div
                key={n}
                className="aspect-square rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all duration-200"
                style={missing ? {
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px dashed rgba(167,139,250,0.15)',
                } : {
                  background: 'rgba(167,139,250,0.12)',
                  border: '1px solid rgba(167,139,250,0.28)',
                  boxShadow: '0 0 10px rgba(167,139,250,0.10)',
                }}
              >
                <span className="text-sm font-bold" style={{ color: missing ? 'rgba(167,139,250,0.25)' : '#c4b5fd' }}>{n}</span>
                {!missing && <span className="text-[8px]" style={{ color: 'rgba(196,181,253,0.45)' }}>×{count}</span>}
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-4 mt-3 text-xs" style={{ color: 'rgba(196,181,253,0.4)' }}>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded" style={{ background: 'rgba(167,139,250,0.12)', border: '1px solid rgba(167,139,250,0.28)' }} />
            {isEnglish ? 'Present' : '已有能量'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded" style={{ background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(167,139,250,0.15)' }} />
            {isEnglish ? 'Missing' : '缺失能量'}
          </span>
        </div>
      </div>

      {/* Soul Profile */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <StatCard icon={<Heart className="w-4 h-4" />} label={isEnglish ? 'Emotional Pattern' : '情感模式'} value={displayReport.emotionalPattern} color="#fda4af" sectionKey="emotional" guidance={isEnglish ? 'Notice your emotional pace and make room for honest, balanced relationships.' : '理解自己的情感節奏，讓關係回到真誠與平衡。'} />
        <StatCard icon={<DollarSign className="w-4 h-4" />} label={isEnglish ? 'Resources' : '財運能量'} value={displayReport.wealthEnergy} color="#fbbf24" sectionKey="wealth" guidance={isEnglish ? 'Recognize your value and use your strengths in sustainable ways.' : '相信你的價值，讓天賦成為穩定而豐盛的力量。'} />
        <StatCard icon={<Star className="w-4 h-4" />} label={isEnglish ? 'Personal Lesson' : '靈魂課題'} value={displayReport.soulLesson} color="#a78bfa" sectionKey="soul_lesson" guidance={isEnglish ? 'Each moment of awareness can help you move toward greater self-understanding.' : '每一次覺察，都是靈魂朝完整更靠近的一步。'} />
        <StatCard icon={<Zap className="w-4 h-4" />} label={isEnglish ? 'Associated Chakra' : '對應脈輪'} value={displayReport.chakra} color={displayReport.chakraColor} sectionKey="chakra" guidance={isEnglish ? 'Care for this area as a reflection practice, alongside practical well-being.' : '溫柔照顧這個能量中心，讓身心重新對齊。'} />
      </div>


      {/* Missing Numbers */}
      {report.missingNumbers.length > 0 && (
        <div
          id="numerology-crystal-healing"
          className="rounded-3xl p-6 space-y-4"
          style={{
            background: 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
            border: '1px solid rgba(255,255,255,0.09)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
          }}
        >
          {/* Section header */}
          <div className="flex items-center gap-2 mb-1">
            <Gem className="w-4 h-4 flex-shrink-0" style={{ color: '#5eead4' }} />
            <h3 className="text-sm font-medium" style={{ color: '#e9d5ff' }}>{copy('Missing Numbers and Crystal Suggestions', '缺失數字 × 水晶療癒方案')}</h3>

          </div>

          {/* Accordion items */}
          <div className="space-y-3">
            {report.missingNumbers.map((n) => {
              const sourceData = missingNumberData[n];
              const data = isEnglish && sourceData ? localizeMissingNumberData(sourceData) : sourceData;
              if (!data) return null;
              const isOpen = expandedMissing === n;

              return (
                <div
                  key={n}
                  className="rounded-2xl overflow-hidden transition-all duration-200"
                  style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <button
                    onClick={() => setExpandedMissing(isOpen ? null : n)}
                    className="w-full flex items-center gap-3 p-4 text-left transition-colors"
                    style={{ background: 'transparent' }}
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{
                        background: 'rgba(167,139,250,0.12)',
                        border: '1px solid rgba(167,139,250,0.22)',
                      }}
                    >
                      <span className="font-bold text-sm" style={{ color: '#c4b5fd' }}>{n}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium" style={{ color: '#e9d5ff' }}>{isEnglish ? `Missing Number ${n} · ${data.challenge}` : `缺失數字 ${n}・${data.challenge}`}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'rgba(196,181,253,0.45)' }}>{data.traits.slice(0, 2).join('・')}</p>
                    </div>
                    {isOpen
                      ? <ChevronUp className="w-4 h-4 flex-shrink-0" style={{ color: 'rgba(167,139,250,0.45)' }} />
                      : <ChevronDown className="w-4 h-4 flex-shrink-0" style={{ color: 'rgba(167,139,250,0.45)' }} />}
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-5 space-y-5 pt-5" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                      {/* Trait tags — always free */}
                      <div className="flex flex-wrap gap-2">
                        {(fullFreeReading ? data.traits : data.traits.slice(0, Math.ceil(data.traits.length / 2))).map(t => (
                          <span
                            key={t}
                            className="text-xs rounded-full px-3 py-1"
                            style={{
                              background: 'rgba(167,139,250,0.08)',
                              border: '1px solid rgba(167,139,250,0.15)',
                              color: 'rgba(196,181,253,0.7)',
                            }}
                          >{t}</span>
                        ))}
                      </div>

                      {/* Blind Spot — always free */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="w-1 h-3.5 rounded-full flex-shrink-0" style={{ background: 'rgba(251,191,36,0.6)' }} />
                          <p className="text-[10px] font-semibold uppercase tracking-[0.15em]" style={{ color: 'rgba(196,181,253,0.45)' }}>{copy('Reflection Prompt', '能量盲點')}</p>
                        </div>
                        <p className="text-sm leading-[1.9] pl-3 border-l" style={{ color: '#e9d5ff', borderColor: 'rgba(251,191,36,0.2)' }}>
                          {fullFreeReading ? data.blindspot : halfText(data.blindspot)}
                        </p>
                      </div>

                      {!fullFreeReading && <FullReadingPrompt isEnglish={isEnglish} onSignIn={onSignInForFullReading} />}
                      {fullFreeReading && <div className="divider-gold" />}

                      {/* Crystal suggestions, affirmation and sharing are part of the full reading */}
                      {fullFreeReading && (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <Gem className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#5eead4' }} />
                            <p className="text-[10px] font-semibold uppercase tracking-[0.15em]" style={{ color: '#5eead4' }}>{copy('Crystal Suggestions', '高頻水晶修復方案')}</p>
                          </div>
                          <p className="text-sm leading-[1.9] pl-3 border-l" style={{ color: '#e9d5ff', borderColor: 'rgba(94,234,212,0.2)' }}>
                            {data.crystalFix}
                          </p>
                          <div className="space-y-3 pl-3 pt-1">
                            {data.crystals.map(c => (
                              <div
                                key={c.nameZh}
                                className="rounded-xl p-4 space-y-2"
                                style={{
                                  background: 'rgba(255,255,255,0.04)',
                                  border: '1px solid rgba(255,255,255,0.08)',
                                  backdropFilter: 'blur(8px)',
                                }}
                              >
                                <div className="flex items-center gap-3">
                                  <div
                                    className="w-9 h-9 rounded-lg flex-shrink-0"
                                    style={{
                                      background: `radial-gradient(circle at 30% 30%, ${c.hex}cc, ${c.hex}44)`,
                                      boxShadow: `0 0 14px ${c.hex}40, inset 0 1px 0 rgba(255,255,255,0.2)`,
                                    }}
                                  />
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium" style={{ color: '#e9d5ff' }}>
                                      {isEnglish ? c.name : c.nameZh}
                                      {!isEnglish && <span className="font-normal text-xs ml-1.5" style={{ color: 'rgba(196,181,253,0.45)' }}>{c.name}</span>}
                                    </p>
                                    <p className="text-xs leading-snug" style={{ color: 'rgba(233,213,255,0.6)' }}>{c.energy}</p>
                                    <p className="text-[10px] mt-0.5" style={{ color: 'rgba(196,181,253,0.35)' }}>{c.chakra}</p>
                                  </div>
                                </div>
                                {c.reason && (
                                  <p className="text-xs leading-relaxed border-l-2 pl-3" style={{ color: 'rgba(233,213,255,0.55)', borderColor: `${c.hex}50` }}>
                                    {c.reason}
                                  </p>
                                )}
                                {c.usage && (
                                  <div className="rounded-lg p-2.5" style={{ background: `${c.hex}08`, border: `1px solid ${c.hex}18` }}>
                                    <p className="text-[10px] uppercase tracking-widest mb-1" style={{ color: `${c.hex}aa` }}>{copy('Optional Reflection', '建議使用方式')}</p>
                                    <p className="text-xs leading-relaxed" style={{ color: 'rgba(233,213,255,0.65)' }}>{c.usage}</p>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                          <div
                            className="rounded-xl p-4 mt-4"
                            style={{
                              background: 'rgba(251,191,36,0.05)',
                              border: '1px solid rgba(251,191,36,0.18)',
                            }}
                          >
                            <p className="text-[10px] uppercase tracking-widest mb-1.5" style={{ color: 'rgba(251,191,36,0.6)' }}>{copy('Affirmation', '能量宣言')}</p>
                            <p className="text-sm italic leading-relaxed" style={{ color: '#e9d5ff' }}>「{data.affirmation}」</p>
                          </div>
                          <NumerologyShareButton group="missing" sectionKey={`missing_${n}`} sectionName={isEnglish ? `Missing Number ${n} · Crystal Suggestions` : `缺失數字 ${n} × 水晶療癒`} number={n} summary={data.crystalFix} guidance={data.affirmation} highlights={data.crystals.map(c => isEnglish ? c.name : c.nameZh)} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Grid Lines */}
      <GridLines report={isEnglish ? { ...displayReport, activeGridLines: displayReport.activeGridLines.map(localizeGridLine) } : displayReport} language={language} tier={tier} onUpgrade={onUpgrade} onAdvancedUnlock={onOracleUnlock} />

      <section className="rounded-3xl p-6 mt-6" style={{ background: 'linear-gradient(135deg, rgba(167,139,250,0.1), rgba(45,212,191,0.06))', border: '1px solid rgba(167,139,250,0.24)' }}>
        <h3 className="mb-3 text-xl font-semibold text-purple-100">{isEnglish ? 'How can you develop your gifts and balance missing numbers?' : '🔮 看清了天賦連線與空缺數字，如何補足能量、發揮最大潛能？'}</h3>
        <div className="space-y-3 leading-7 text-purple-100/85">
          {isEnglish ? <p>Grid patterns and missing numbers can be prompts for noticing strengths and practice areas. Wade Huang combines numerology reflection with crystal and inner-guidance practices.</p> : <>
            <p>九宮格裡的每一條連線都是你與生俱來的超能力，而空白的數字則代表此生需要練習的課題。單靠意志力去硬補短板往往很累，從「能量場」著手調頻，才能讓改變自然發生。</p>
            <p>兼具<strong>高階水晶治療師</strong>專業與 <strong>20 多年密宗內修底蘊</strong>的<strong>韋德老師</strong>，能透過你的靈數結構看見背後的能量卡點，並結合水晶調頻與內在引導，協助你修復失衡的頻率、放大天賦優勢，讓潛能真正落地開花。</p>
          </>}
        </div>
        <a href="https://lin.ee/Z1mvseQ" target="_blank" rel="noreferrer" className="mt-5 inline-flex rounded-xl bg-purple-300 px-5 py-3 font-semibold text-slate-950 hover:bg-purple-200">{isEnglish ? 'Book a one-on-one numerology reading →' : '預約韋德老師 1對1 靈數天賦解讀與能量調頻 →'}</a>
      </section>

      {/* Personal Year Forecast */}
      <PersonalYearForecast
        language={language}
        report={report}
        forecastUnlocked={forecastUnlocked}
        onForecastUnlock={onForecastUnlock}
      />

      <section className="rounded-3xl p-6 mt-6" style={{ background: 'linear-gradient(135deg, rgba(251,191,36,0.08), rgba(167,139,250,0.08))', border: '1px solid rgba(251,191,36,0.22)' }}>
        <h3 className="mb-3 text-xl font-semibold text-amber-100">{isEnglish ? 'Ready to make the most of your personal-year themes?' : '⏳ 掌握了今年的流年運勢，下一步該如何順勢而為？'}</h3>
        <div className="space-y-3 leading-7 text-purple-100/85">
          {isEnglish ? <p>Personal-year numbers describe a season for action, reflection, or release. Wade Huang helps translate numerology trends into practical choices for work, relationships, and life direction.</p> : <>
            <p>流年數字揭示了你當下所處的生命季節——該衝刺、該沉澱，還是該斷捨離。但面對事業轉換、感情抉擇或財務規劃等現實難題，往往需要更細膩的局勢拆解。</p>
            <p><strong>韋德老師</strong>擁有超過 10 年命理實戰經驗（精研生命靈數、紫微、八字與塔羅），擅長將理性的命理趨勢轉化為具體可行的行動策略。若你正站在人生的十字路口，想為接下來的流年做出最穩妥的規劃，歡迎讓老師陪你一起看清局勢、精準布局。</p>
          </>}
        </div>
        <a href="https://lin.ee/Z1mvseQ" target="_blank" rel="noreferrer" className="mt-5 inline-flex rounded-xl bg-amber-300 px-5 py-3 font-semibold text-slate-950 hover:bg-amber-200">{isEnglish ? 'Book a one-on-one consultation →' : '預約韋德老師 1對1 流年趨勢與人生方向深度諮詢 →'}</a>
      </section>

      {/* Oracle Cross Analysis */}
      {oracleCard && (
        <OracleReading
          language={language}
          report={report}
          card={oracleCard}
          tier={tier}
          oracleUnlocked={oracleUnlocked}
          onOracleUnlock={onOracleUnlock}
        />
      )}

      {/* Crystal Grid + Bracelet Recommendation — advanced tier */}
      {oracleUnlocked ? (
        <div id="numerology-advanced-crystal">
          <CrystalBracelet language={language} report={report} />
        </div>
      ) : (
        <div
          id="numerology-advanced-crystal"
          className="rounded-3xl p-6 space-y-4"
          style={{
            background: 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
            border: '1px solid rgba(255,255,255,0.09)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
          }}
        >
          <div className="flex items-center gap-2">
            <Gem className="w-4 h-4" style={{ color: '#5eead4' }} />
            <h3 className="text-sm font-medium" style={{ color: '#e9d5ff' }}>{copy('Optional Crystal Arrangement', '神聖水晶陣指引')}</h3>
          </div>
          <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ filter: 'blur(5px)', pointerEvents: 'none', userSelect: 'none' }}>
              <div className="rounded-2xl p-5 space-y-3" style={{ background: 'rgba(94,234,212,0.06)', border: '1px solid rgba(94,234,212,0.14)' }}>
                <p className="text-sm leading-[1.9]" style={{ color: 'rgba(233,213,255,0.72)' }}>
                  {copy('Explore a symbolic crystal arrangement inspired by your Life Path profile. Crystal practices are optional and do not guarantee effects.', '依照你的生命靈數配置專屬水晶陣，包含陣法、陣型、擺放位置、啟動方式與能量平衡功能。')}
                </p>
              </div>
              <div className="flex items-center gap-2 mt-5 mb-3">
                <Star className="w-4 h-4" style={{ color: '#fbbf24' }} />
                <h3 className="text-sm font-medium" style={{ color: '#e9d5ff' }}>{copy('Crystal Associations', '專屬水晶手串推薦')}</h3>
              </div>
              <div className="rounded-2xl p-5 space-y-3" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}>
                <p className="text-sm" style={{ color: 'rgba(196,181,253,0.62)' }}>{copy('Selected stones · Reflection themes · Optional associations', '你的專屬能量配方 · 能量主題手串 · 水晶搭配建議')}</p>
              </div>
            </div>
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to bottom, rgba(9,5,20,0.24) 0%, rgba(9,5,20,0.78) 55%, rgba(9,5,20,0.96) 100%)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12,
              padding: 18,
            }}>
              <Lock className="w-6 h-6" style={{ color: '#a78bfa' }} />
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#c4b5fd', textAlign: 'center' }}>
                {copy('Unlock the Advanced plan to view the crystal arrangement and bracelet reflections.', '解鎖進階版後，神聖水晶陣指引與專屬水晶手串推薦將一起開啟')}
              </p>
              <button
                onClick={onOracleUnlock}
                style={{
                  padding: '10px 22px', borderRadius: 11,
                  border: '1px solid rgba(167,139,250,0.38)',
                  background: 'linear-gradient(135deg, rgba(167,139,250,0.22), rgba(167,139,250,0.08))',
                  color: '#c4b5fd', fontSize: 13, fontWeight: 700,
                  cursor: 'pointer', touchAction: 'manipulation',
                } as React.CSSProperties}
              >
                {copy('Unlock Advanced · NT$499', '解鎖進階版 NT$499')}
              </button>
            </div>
          </div>
        </div>
      )}

      <NumerologyShareButton
        group="summary" sectionKey="report_summary" sectionName={copy('Full Numerology Report', '完整生命靈數解析')}
        summary={report.lifePathDescription} guidance={report.soulLesson}
        highlights={[report.emotionalPattern, report.wealthEnergy, report.chakra]}
        scope="report_summary" reportButton
      />

      <EgyptianMeditationRecommendation language={language} />

      <a
        href="/chakra-test?booking=1"
        className="mt-6 flex items-center justify-center rounded-2xl bg-gradient-to-r from-violet-600 to-amber-500 px-5 py-4 text-center font-semibold text-amber-50 shadow-lg transition hover:-translate-y-0.5 hover:shadow-amber-400/30"
      >
        韋德老師光體淨化 →
      </a>

      {/* Reset */}
      <button
        onClick={onReset}
        className="w-full py-3 rounded-2xl text-sm transition-all duration-200"
        style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
          color: 'rgba(196,181,253,0.45)',
        }}
      >
        {copy('Enter a different birth date', '重新輸入生日')}
      </button>
    </div>
  );
}
