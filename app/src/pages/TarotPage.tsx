import { useCallback, useState, useEffect, useRef } from 'react';
import CardShuffleAnimation from '../components/CardShuffleAnimation';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, RotateCcw, Sparkles, Layers, Columns3, Compass, Hourglass } from 'lucide-react';
import { getPastLifePositionGuide } from '../utils/pastLifeInterpretation';
import { CrystalGridPromoModal } from '../components/CrystalGridPromoModal';
import { CrystalReminderBar } from '../components/CrystalReminderBar';
import { useCrystalPromo } from '../hooks/useCrystalPromo';
import TarotCourseCTA from '../components/TarotCourseCTA';
import { InlineEmailUnlock } from '../components/InlineEmailUnlock';
import { TarotLoginGate } from '../components/TarotLoginGate';
import { MembershipGate } from '../components/MembershipGate';
import { ResonanceCTA } from '../components/ResonanceCTA';
import TarotResonanceCTA from '../components/TarotResonanceCTA';
import { useConversionTracking } from '../hooks/useConversionTracking';
import { useDeck, pickRandomCards, unlockSpreadCards } from '../hooks/useDeck';
import { checkoutApi, type CardPreview, type UnlockedCard } from '../lib/api';
import { useSingleCardGate } from '../hooks/useSingleCardGate';
import { useMultiSpreadGate } from '../hooks/useMultiSpreadGate';
import { submitToEcpay } from '../lib/ecpayRedirect';
import { isTarotSubscriptionPlan, TAROT_SUBSCRIPTION } from '../lib/tarot-subscription';
import { clearPendingDraw, consumePendingSingleDraw, readPendingDraw, savePendingDraw } from '../lib/pendingDraw';
import ShareReadingSection from '../components/ShareReadingSection';
import { trackReadingStart, type OracleSpreadId } from '../lib/ga4';
import { BundleCreditStatus, OraclePricingPlans } from '../components/OraclePricingPlans';
import { getLanguageFromPath, localizeCardLabel, t, translations } from '../lib/i18n';
import { ReviewHomeSection } from '../components/ReviewHomeSection';
import { getRelatedServiceRecommendation } from '../lib/relatedServiceRecommendation';

interface TarotCard {
  id: string;
  name: string;
  nameChinese: string;
  arcana: 'major' | 'minor';
  suit?: 'wands' | 'cups' | 'swords' | 'pentacles';
  number?: number;
  uprightMeaning: string;
  reversedMeaning: string;
  keywords: string[];
  image: string;
  detailedInterpretation?: {
    coreKeywords: { upright: string[]; reversed: string[]; uprightExplanation: string; reversedExplanation: string };
    energyFlow: { direction: string; type: string; description: string };
    timing: { speed: string; description: string };
    advice: { upright: string; reversed: string };
    chakra: { primary: string; issue: string; healingNote: string };
    soulMessage: { upright: string; reversed: string };
  };
}

interface TarotGated {
  uprightMeaning: string;
  reversedMeaning: string;
  detailedInterpretation?: TarotCard['detailedInterpretation'];
}

function buildShim(preview: CardPreview, gated?: TarotGated): TarotCard {
  const p = preview.preview as { keywords?: string[]; arcana?: string; suit?: string; number?: number };
  return {
    id: preview.card_key,
    name: preview.name_secondary ?? preview.name,
    nameChinese: preview.name,
    arcana: (p.arcana as 'major' | 'minor') ?? 'major',
    suit: p.suit as TarotCard['suit'],
    number: p.number,
    keywords: p.keywords ?? [],
    image: preview.image ?? '',
    uprightMeaning: gated?.uprightMeaning ?? preview.upright_excerpt ?? '',
    reversedMeaning: gated?.reversedMeaning ?? preview.reversed_excerpt ?? '',
    detailedInterpretation: gated?.detailedInterpretation,
  };
}

type SpreadType = 'single' | 'three' | 'celtic' | 'pastlife';

const SPREAD_IDS: Record<SpreadType, OracleSpreadId> = {
  single: 'tarot_single',
  three: 'tarot_three',
  celtic: 'tarot_celtic',
  pastlife: 'tarot_pastlife'
};

const PAST_LIFE_POSITIONS = [
  '前世身份能量', '前世關鍵事件', '帶來的影響', '今生呈現的問題',
  '重複的模式', '靈魂要釋放的', '解鎖與療癒方式',
];

const CELTIC_CROSS_POSITIONS = [
  '當前狀況',
  '挑戰/障礙',
  '根源/過去',
  '近期過去',
  '可能未來',
  '近期未來',
  '內在態度',
  '外在影響',
  '希望/恐懼',
  '最終結果',
] as const;
const CELTIC_CROSS_POSITIONS_EN = [
  'Present Situation', 'Challenge / Obstacle', 'Root / Past', 'Recent Past', 'Possible Future',
  'Near Future', 'Inner Attitude', 'External Influences', 'Hopes / Fears', 'Potential Outcome',
] as const;
const CELTIC_CROSS_LAYOUT_POSITIONS = [
  '現況', '挑戰', '根源', '過去', '目標',
  '未來', '自己', '環境', '希望/恐懼', '結果',
] as const;
const CELTIC_CROSS_LAYOUT_POSITIONS_EN = [
  'Present', 'Challenge', 'Root', 'Past', 'Goal',
  'Future', 'Self', 'Environment', 'Hopes / Fears', 'Outcome',
] as const;
const PAST_LIFE_POSITIONS_EN = [
  'Past-Life Identity', 'A Defining Event', 'Its Lasting Influence', 'Patterns in This Life',
  'Recurring Patterns', 'What to Release', 'Reflection and Healing',
] as const;
const PAST_LIFE_HOOKS_EN = [
  'The challenge you face today may have roots in experiences you have not fully explored.',
  'This card invites you to reflect on a story or commitment that may feel unfinished.',
  '', '', '', '', '',
] as const;

interface DrawnCard {
  preview: CardPreview;
  card: TarotCard;
  isReversed: boolean;
  revealed: boolean;
  position?: string;
}

function TarotPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const language = getLanguageFromPath(location.pathname);
  const isEnglish = language === 'en';
  const copy = translations[language].tarot;
  const cardLabel = (label: string) => localizeCardLabel(label, language);
  const cardName = (card: TarotCard) => isEnglish ? card.name : card.nameChinese;
  const celticPosition = (index: number) => isEnglish ? CELTIC_CROSS_POSITIONS_EN[index] : CELTIC_CROSS_POSITIONS[index];
  const pastLifePosition = (index: number) => isEnglish ? PAST_LIFE_POSITIONS_EN[index] : getPastLifePositionGuide(index).sectionTitle;
  const pastLifeHook = (index: number) => isEnglish ? PAST_LIFE_HOOKS_EN[index] : getPastLifePositionGuide(index).emotionalHook;
  const pastLifeReading = (index: number, meaning: string) => {
    if (!isEnglish) return getPastLifePositionGuide(index).guideText(meaning, undefined);
    const passages = [
      `Consider the qualities represented by this card as a reflective lens on a possible past-life identity.\n\n${meaning}\n\nRather than treating this as a factual account, use it to explore roles, responsibilities, and expectations that may still resonate with you.`,
      `This card offers a prompt to reflect on a defining event or turning point.\n\n${meaning}\n\nNotice what choices, losses, or commitments this theme brings to mind, and consider what meaning it holds for you today.`,
      `${meaning}\n\nReflect on how earlier experiences may shape the way you protect yourself, respond to uncertainty, or build trust in the present.`,
      `This card points to a pattern worth noticing in your current life.\n\n${meaning}\n\nConsider whether a familiar response appears in new relationships or opportunities, and what other choices might now be available.`,
      `Look for themes that seem to repeat across different situations.\n\n${meaning}\n\nNoticing a pattern can help you respond with greater awareness; it does not mean that you are bound to repeat it.`,
      `${meaning}\n\nThis card invites you to consider what expectations, stories, or burdens you may be ready to question or release.`,
      `${meaning}\n\nUse this as a prompt for reflection. Small, intentional choices and support from trusted people can help you explore a different way forward.`,
    ];
    return passages[index] ?? passages[0];
  };
  const { cards: deck, error: deckError } = useDeck('tarot');
  const initialSpread = ((): SpreadType => {
    const q = searchParams.get('spread');
    return q === 'three' || q === 'celtic' || q === 'pastlife' || q === 'single' ? q : 'single';
  })();
  const [spreadType, setSpreadType] = useState<SpreadType>(initialSpread);
  const [drawnCards, setDrawnCards] = useState<DrawnCard[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [showCardLayout, setShowCardLayout] = useState(initialSpread !== 'single' || searchParams.get('spread') === 'single');
  const [isLocallyUnlocked, setIsLocallyUnlocked] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const visibleUnlockError = isEnglish && unlockError ? 'Unable to unlock this reading. Please try again.' : unlockError;
  const visibleDeckError = isEnglish && deckError && !deckError.startsWith('English ')
    ? 'Unable to load the tarot deck. Please try again.'
    : deckError;
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const [isUnlocked, setIsUnlocked] = useState(false);
  const allCardsRevealed = hasDrawn && drawnCards.every(card => card.revealed);
  const { showModal, showReminder, handleClose, handleReminderClose } = useCrystalPromo(allCardsRevealed);
  const { trackEvent } = useConversionTracking();

  const isMultiCardSpread = spreadType !== 'single';

  useEffect(() => {
    if (!deck || drawnCards.length > 0) return;
    const pending = consumePendingSingleDraw('tarot_single');
    if (!pending) return;
    const preview = deck.find((c) => c.card_key === pending.card_key);
    if (!preview) return;
    setSpreadType('single');
    setShowCardLayout(true);
    setDrawnCards([{
      preview,
      card: buildShim(preview),
      isReversed: !!pending.reversed,
      revealed: true,
    }]);
    setHasDrawn(true);
    setIsUnlocked(false);
  }, [deck, drawnCards.length]);

  const singleGate = useSingleCardGate({
    spreadId: 'tarot_single',
    cardKey: spreadType === 'single' && drawnCards.length === 1 ? drawnCards[0].preview.card_key : null,
    reversed: drawnCards.length === 1 ? drawnCards[0].isReversed : false,
    enabled: spreadType === 'single' && hasDrawn && drawnCards.length === 1 && !isUnlocked,
  });

  useEffect(() => {
    if (!singleGate.unlockedCard) return;
    setDrawnCards((prev) => prev.map((d, i) =>
      i === 0 ? { ...d, card: buildShim(d.preview, singleGate.unlockedCard!.gated as unknown as TarotGated) } : d
    ));
    setIsUnlocked(true);
  }, [singleGate.unlockedCard]);

  const multiPicks = isMultiCardSpread && hasDrawn && drawnCards.length > 0 && !isLocallyUnlocked
    ? drawnCards.map((d, i) => ({ card_key: d.preview.card_key, position: i + 1, reversed: d.isReversed }))
    : null;
  const multiGate = useMultiSpreadGate({
    spreadId: SPREAD_IDS[spreadType],
    picks: multiPicks,
    enabled: isMultiCardSpread && hasDrawn && drawnCards.length > 0 && !isLocallyUnlocked,
  });

  useEffect(() => {
    if (!multiGate.unlockedCards) return;
    const byKey = new Map(multiGate.unlockedCards.map((u) => [u.card_key, u]));
    setDrawnCards((prev) => prev.map((d) => {
      const u = byKey.get(d.preview.card_key);
      return u ? { ...d, card: buildShim(d.preview, u.gated as unknown as TarotGated) } : d;
    }));
    setIsLocallyUnlocked(true);
    clearPendingDraw();
  }, [multiGate.unlockedCards]);

  const restorePendingMultiDraw = useCallback((pending: NonNullable<ReturnType<typeof readPendingDraw>>) => {
    if (!deck?.length) return false;
    const restoredSpread = (Object.entries(SPREAD_IDS).find(([, spreadId]) => spreadId === pending.spread_id)?.[0] ?? null) as SpreadType | null;
    if (!restoredSpread || restoredSpread === 'single') return false;

    const restored: DrawnCard[] = [];
    for (let index = 0; index < pending.picks.length; index++) {
      const pick = pending.picks[index];
      const preview = deck.find((card) => card.card_key === pick.card_key);
      if (!preview) return false;
      restored.push({
        preview,
        card: buildShim(preview),
        isReversed: !!pick.reversed,
        revealed: true,
        position: restoredSpread === 'pastlife' ? PAST_LIFE_POSITIONS[index] : undefined,
      });
    }
    if (restored.length === 0) return false;

    setSpreadType(restoredSpread);
    setShowCardLayout(true);
    setDrawnCards(restored);
    setHasDrawn(true);
    setIsLocallyUnlocked(false);
    setIsUnlocked(false);
    setUnlockError(null);
    return true;
  }, [deck]);

  const pendingDrawRestoreStartedRef = useRef(false);
  useEffect(() => {
    if (pendingDrawRestoreStartedRef.current || !deck?.length || searchParams.has('order_id')) return;
    if (hasDrawn || drawnCards.length > 0) return;
    const pending = readPendingDraw();
    if (!pending) return;
    if (!['tarot_three', 'tarot_celtic', 'tarot_pastlife'].includes(pending.spread_id)) return;
    pendingDrawRestoreStartedRef.current = true;
    if (!restorePendingMultiDraw(pending)) setUnlockError('無法還原先前的牌陣，請重新抽牌');
  }, [deck, drawnCards.length, hasDrawn, restorePendingMultiDraw, searchParams]);

  useEffect(() => {
    if (!hasDrawn || isLocallyUnlocked || spreadType === 'single' || drawnCards.length === 0) return;
    savePendingDraw(SPREAD_IDS[spreadType], drawnCards.map((drawn, index) => ({
      card_key: drawn.preview.card_key,
      position: index + 1,
      reversed: drawn.isReversed,
    })));
  }, [drawnCards, hasDrawn, isLocallyUnlocked, spreadType]);

  const handleEmailSubmitted = (email: string, card?: UnlockedCard) => {
    singleGate.onEmailUnlocked(email, card);
    if (card) trackEvent('unlocked', { readingType: 'tarot_single', email });
  };

  const handleCheckout = async () => {
    if (isCheckingOut) return;
    setUnlockError(null);
    setIsCheckingOut(true);
    try {
      const { ecpay, order_id, admin_unlocked } = await checkoutApi.createOrder(
        TAROT_SUBSCRIPTION.id,
      );
      if (admin_unlocked) {
        navigate(`/checkout/return?order_id=${encodeURIComponent(order_id)}`);
        return;
      }
      if (!ecpay) {
        setUnlockError('結帳資料缺失,請重試');
        setIsCheckingOut(false);
        return;
      }
      submitToEcpay(ecpay, () => { setUnlockError('跳轉至綠界失敗'); setIsCheckingOut(false); });
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : '付款失敗');
      setIsCheckingOut(false);
    }
  };

  const drawSingleCard = () => {
    if (!deck || deck.length === 0) return;
    clearPendingDraw();
    trackReadingStart('tarot_single');

    setIsDrawing(true);
    setHasDrawn(false);
    setIsUnlocked(false);
    setIsLocallyUnlocked(false);

    setTimeout(() => {
      const pick = pickRandomCards(deck, 1)[0];
      const drawn: DrawnCard[] = [{
        preview: pick,
        card: buildShim(pick),
        isReversed: Math.random() > 0.5,
        revealed: false,
      }];

      setDrawnCards(drawn);
      setIsDrawing(false);
      setHasDrawn(true);
    }, 1500);
  };

  const drawnCardsRef = useRef(drawnCards);
  drawnCardsRef.current = drawnCards;

  useEffect(() => {
    const currentDrawnCards = drawnCardsRef.current;
    if (hasDrawn && currentDrawnCards.length > 0) {
      currentDrawnCards.forEach((_, index) => {
        setTimeout(() => {
          setDrawnCards(prev =>
            prev.map((card, i) =>
              i === index ? { ...card, revealed: true } : card
            )
          );
        }, index * 400);
      });
    }
  }, [hasDrawn]);

  useEffect(() => {
    if (hasDrawn) {
      window.scrollTo(0, 0);
    }
  }, [hasDrawn]);


  const restoreStartedRef = useRef(false);
  useEffect(() => {
    if (restoreStartedRef.current) return;
    const orderId = searchParams.get('order_id');
    const orderToken = searchParams.get('order_token');
    if (!orderId || !deck || deck.length === 0) return;
    restoreStartedRef.current = true;

    (async () => {
      try {
        const { order } = await checkoutApi.getOrder(orderId, orderToken);
        if (isTarotSubscriptionPlan(order.item_id) && order.status === 'paid') {
          const pending = readPendingDraw();
          const isTarotPending = !!pending && ['tarot_three', 'tarot_celtic', 'tarot_pastlife'].includes(pending.spread_id);
          if (isTarotPending && !restorePendingMultiDraw(pending!)) {
            setUnlockError('無法還原先前的牌陣，請重新抽牌');
          }
          window.dispatchEvent(new Event('tarot-entitlement-changed'));
          const next = new URLSearchParams(searchParams);
          next.delete('order_id');
          next.delete('order_token');
          next.delete('return_to');
          setSearchParams(next, { replace: true });
          return;
        }
        if (!order.picks || order.status !== 'paid') {
          setUnlockError('無法還原此訂單(status/picks 不符)');
          return;
        }

        const itemToSpread: Record<string, SpreadType> = {
          tarot_three: 'three',
          tarot_celtic: 'celtic',
          tarot_pastlife: 'pastlife',
        };
        const restoredSpread = itemToSpread[order.item_id];
        if (!restoredSpread) {
          setUnlockError(`此訂單是 ${order.item_id},不適用此頁`);
          return;
        }

        const restored: DrawnCard[] = [];
        for (let i = 0; i < order.picks.length; i++) {
          const pick = order.picks[i];
          const preview = deck.find((c) => c.card_key === pick.card_key);
          if (!preview) {
            setUnlockError(`牌組對不上,找不到 card_key=${pick.card_key}`);
            return;
          }
          restored.push({
            preview,
            card: buildShim(preview),
            isReversed: pick.reversed ?? false,
            revealed: true,
            position: restoredSpread === 'pastlife' ? PAST_LIFE_POSITIONS[i] : undefined,
          });
        }

        setSpreadType(restoredSpread);
        setShowCardLayout(true);
        setDrawnCards(restored);
        setHasDrawn(true);

        try {
          const picks = restored.map((d, i) => ({
            card_key: d.preview.card_key,
            position: i + 1,
            reversed: d.isReversed,
          }));
          const unlocked = await unlockSpreadCards(SPREAD_IDS[restoredSpread], picks, order.id, orderToken);
          const byKey = new Map(unlocked.map((u) => [u.card_key, u]));
          setDrawnCards((prev) => prev.map((d) => {
            const u = byKey.get(d.preview.card_key);
            return u ? { ...d, card: buildShim(d.preview, u.gated as unknown as TarotGated) } : d;
          }));
          setIsLocallyUnlocked(true);
        } catch (err) {
          setUnlockError(err instanceof Error ? err.message : '解鎖失敗,請稍後再試');
        }
      } catch (e) {
        setUnlockError(e instanceof Error ? `還原訂單失敗:${e.message}` : '還原訂單失敗');
      }
    })();
  }, [searchParams, deck, restorePendingMultiDraw, setSearchParams]);

  const performDraw = () => {
    if (!deck || deck.length === 0) return;
    clearPendingDraw();
    trackReadingStart(SPREAD_IDS[spreadType]);

    setIsDrawing(true);
    setHasDrawn(false);
    setIsLocallyUnlocked(false);
    setUnlockError(null);

    const cardCount = spreadType === 'single' ? 1 : spreadType === 'three' ? 3 : spreadType === 'pastlife' ? 7 : 10;

    setTimeout(() => {
      const pastLifePositions = [
        '前世身份能量',
        '前世關鍵事件',
        '帶來的影響',
        '今生呈現的問題',
        '重複的模式',
        '靈魂要釋放的',
        '解鎖與療癒方式',
      ];

      const picks = pickRandomCards(deck, cardCount);
      const drawn: DrawnCard[] = picks.map((pick, i) => ({
        preview: pick,
        card: buildShim(pick),
        isReversed: Math.random() > 0.5,
        revealed: false,
        position: spreadType === 'pastlife' ? pastLifePositions[i] : undefined,
      }));

      setDrawnCards(drawn);
      setIsDrawing(false);
      setHasDrawn(true);
    }, 1500);
  };

  const resetDraw = () => {
    clearPendingDraw();
    setDrawnCards([]);
    setHasDrawn(false);
    setShowCardLayout(false);
    setIsUnlocked(false);
    setIsLocallyUnlocked(false);
  };

  const handleSpreadTypeChange = (newSpreadType: SpreadType) => {
    clearPendingDraw();
    setSpreadType(newSpreadType);
    setIsLocallyUnlocked(false);
    setShowCardLayout(true);
  };

  const getPreviewText = (text: string): string => {
    return text.slice(0, Math.floor(text.length * 0.5)) + '...';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-orange-950 to-slate-900 text-white">

      <div className="relative max-w-[1100px] mx-auto px-6 sm:px-10 py-12 sm:py-16">
        {visibleDeckError && <p role="status" className="mb-5 text-center text-sm text-amber-200/80">{visibleDeckError}</p>}
        <section className="text-center pb-12">
          <div className="flex justify-center text-orange-500 mb-8">
            <DeckSigil />
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl text-orange-100 tracking-[0.25em] sm:tracking-[0.4em] mb-5">{t('tarot.title', language)}</h1>
          <p className="whitespace-pre-line text-base sm:text-lg text-orange-300/80 leading-loose tracking-wide max-w-md mx-auto">{t('tarot.tagline', language)}</p>
        </section>

        <div className="max-w-6xl mx-auto">
          {!hasDrawn && !isDrawing && !showCardLayout && (
            <>
              <div className="mb-12">
                <p className="text-center text-xs sm:text-sm tracking-[0.6em] text-orange-400/80 mb-2">{t('tarot.chooseSpread', language)}</p>
                <div className="ornamental-divider mb-10">
                  <svg viewBox="-8 -8 16 16" className="w-3 h-3" fill="currentColor">
                    <path d="M 0 -6 L 6 0 L 0 6 L -6 0 Z" />
                    <circle r="1.2" fill="#07091a" />
                  </svg>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 max-w-5xl mx-auto">
                  {([
                    { key: 'single', Icon: Layers },
                    { key: 'three', Icon: Columns3 },
                    { key: 'celtic', Icon: Compass },
                    { key: 'pastlife', Icon: Hourglass },
                  ] as const).map((s) => (
                    <button
                      key={s.key}
                      onClick={() => handleSpreadTypeChange(s.key)}
                      className={`spread-choice ${spreadType === s.key ? 'spread-choice-active' : ''}`}
                    >
                      <s.Icon className="w-7 h-7 mb-4 text-orange-400" strokeWidth={1.3} />
                      <h3 className="font-serif text-base sm:text-lg text-orange-100 mb-2 tracking-[0.18em]">{t(`tarot.spreads.${s.key}.title`, language)}</h3>
                      <p className="text-xs sm:text-sm text-orange-300/75 leading-relaxed">{t(`tarot.spreads.${s.key}.description`, language)}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6 mt-16">
                <div className="bg-slate-800 border-2 border-orange-500/20 rounded-2xl p-6 shadow-lg">
                  <h3 className="text-orange-200 text-xl font-medium mb-4 tracking-wide">{t('tarot.aboutTitle', language)}</h3>
                  <p className="text-orange-100/80 leading-relaxed">
                    {t('tarot.aboutDescription', language)}
                  </p>
                </div>

                <div className="bg-slate-800 border-2 border-orange-500/20 rounded-2xl p-6 shadow-lg">
                  <h3 className="text-orange-200 text-xl font-medium mb-4 tracking-wide">{t('tarot.howToUse', language)}</h3>
                  <ul className="space-y-2 text-orange-100/80">
                    {copy.steps.map((step) => <li key={step} className="flex items-start gap-2"><span className="text-orange-400 mt-1">•</span><span>{step}</span></li>)}
                  </ul>
                </div>
              </div>
            </>
          )}

          {showCardLayout && !hasDrawn && !isDrawing && spreadType === 'single' && (
            <div className="max-w-4xl mx-auto animate-fade-in">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-serif text-orange-100 mb-4">{t('tarot.prepareTitle', language)}</h2>
                <p className="text-orange-200/80 text-lg">{t('tarot.prepareDescription', language)}</p>
              </div>

              <div className="bg-slate-900 border-2 border-orange-500/30 rounded-2xl p-12 mb-8 flex items-center justify-center">
                <div className="w-48 aspect-[2/3] bg-slate-800 rounded-xl border-2 border-orange-500/20 flex items-center justify-center">
                  <Sparkles className="w-16 h-16 text-orange-400/30" />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <button onClick={drawSingleCard} className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white font-medium rounded-xl shadow-lg hover:shadow-orange-500/50 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed">
                  <Sparkles className="w-5 h-5" strokeWidth={1.4} />
                  {t('tarot.draw', language)}
                </button>
                <button onClick={resetDraw} className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-slate-800/60 border-2 border-orange-500/30 rounded-xl hover:bg-slate-700/60 hover:border-orange-400/50 transition-all text-orange-200">
                  <RotateCcw className="w-4 h-4" strokeWidth={1.4} />
                  {t('tarot.chooseAgain', language)}
                </button>
              </div>
            </div>
          )}

          {showCardLayout && !hasDrawn && !isDrawing && spreadType !== 'single' && (
            <div className="max-w-5xl mx-auto animate-fade-in">

              <div className="text-center mb-8">
                <h2 className="text-3xl font-serif text-orange-100 mb-3">
                  {spreadType === 'three' && (isEnglish ? 'Three-Card Spread' : '三張牌陣')}
                  {spreadType === 'celtic' && (isEnglish ? 'Celtic Cross Spread' : '凱爾特十字牌陣')}
                  {spreadType === 'pastlife' && cardLabel('前世因果解鎖陣')}
                </h2>
                <p className="text-orange-200/80">
                  {spreadType === 'three' && (isEnglish ? 'Explore themes across your past, present, and future.' : '探索過去、現在與未來的時間軸')}
                  {spreadType === 'celtic' && (isEnglish ? 'Explore different perspectives on your question.' : '深度探索問題的各個面向')}
                  {spreadType === 'pastlife' && (isEnglish ? 'Reflect on recurring themes and personal growth.' : '揭開前世今生的因果連結')}
                </p>
              </div>


              {spreadType === 'three' && (
                <div className="grid grid-cols-3 gap-4 max-w-3xl mx-auto mb-8">
                  {(isEnglish ? ['Past', 'Present', 'Future'] : ['過去', '現在', '未來']).map((position, index) => (
                    <div key={index} className="bg-slate-800/80 border border-orange-500/30 rounded-lg p-4">
                      <div className="flex flex-col items-center gap-3">
                        <span className="flex items-center justify-center w-8 h-8 bg-orange-600/50 rounded-full text-sm font-bold border border-orange-400/50">
                          {index + 1}
                        </span>
                        <div className="w-full aspect-[2/3] bg-slate-800 rounded-lg border border-orange-500/20 flex items-center justify-center">
                          <Sparkles className="w-10 h-10 text-orange-400/30" />
                        </div>
                        <p className="text-sm text-orange-100 font-medium">{position}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {spreadType === 'celtic' && (
                <div className="max-w-3xl mx-auto mb-8 px-1 sm:px-4">
                  <div className="grid grid-cols-5 gap-x-1.5 gap-y-5 sm:gap-x-4 sm:gap-y-6">
                    {CELTIC_CROSS_LAYOUT_POSITIONS_EN.map((englishPosition, index) => (
                      <div key={index} className="min-w-0 flex flex-col items-center gap-1.5 sm:gap-2">
                        <div className="relative w-full max-w-[5.5rem] sm:max-w-[6.5rem] aspect-[2/3] bg-slate-800/80 border border-orange-500/30 rounded-md sm:rounded-lg shadow-md flex items-center justify-center">
                          <span className="absolute -top-2 left-1/2 -translate-x-1/2 flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 bg-orange-600/80 rounded-full text-[10px] sm:text-xs font-bold border border-orange-300/60 shadow">
                            {index + 1}
                          </span>
                          <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-orange-400/30" />
                        </div>
                        <p className="min-h-[1.75rem] text-[9px] sm:text-xs text-orange-100 text-center leading-tight break-keep">
                          {isEnglish ? englishPosition : CELTIC_CROSS_LAYOUT_POSITIONS[index]}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {spreadType === 'pastlife' && (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-w-5xl mx-auto mb-8">
                  {(isEnglish ? PAST_LIFE_POSITIONS_EN : PAST_LIFE_POSITIONS).map((position, index) => (
                    <div key={index} className="bg-slate-800/80 border border-orange-500/30 rounded-lg p-3">
                      <div className="flex flex-col items-center gap-2">
                        <span className="flex items-center justify-center w-7 h-7 bg-orange-600/50 rounded-full text-xs font-bold border border-orange-400/50">
                          {index + 1}
                        </span>
                        <div className="w-full aspect-[2/3] bg-slate-800 rounded-lg border border-orange-500/20 flex items-center justify-center">
                          <Sparkles className="w-8 h-8 text-orange-400/30" />
                        </div>
                        <p className="text-xs text-orange-100 text-center leading-tight">{position}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <button onClick={performDraw} disabled={isDrawing} className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white font-medium rounded-xl shadow-lg hover:shadow-orange-500/50 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed">
                  <Sparkles className="w-5 h-5" strokeWidth={1.4} />
                  {t('tarot.drawCards', language)}
                </button>
                <button onClick={resetDraw} className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-slate-800/60 border-2 border-orange-500/30 rounded-xl hover:bg-slate-700/60 hover:border-orange-400/50 transition-all text-orange-200">
                  <RotateCcw className="w-4 h-4" strokeWidth={1.4} />
                  {isEnglish ? 'Choose Another Spread' : '重 選 牌 陣'}
                </button>
              </div>
            </div>
          )}

          {isDrawing && <CardShuffleAnimation message={isEnglish ? 'Shuffling your cards…' : undefined} />}

          {hasDrawn && drawnCards.length > 0 && (
            <div className="space-y-8">
              {spreadType === 'single' && drawnCards[0].revealed && (
                <div className="bg-slate-900 border-2 border-orange-500/40 rounded-3xl p-8 md:p-12 shadow-2xl animate-fade-in">
                  <div className="text-center mb-8">
                    <div className="inline-block mb-4">
                      {drawnCards[0].isReversed && (
                        <div className="inline-block px-4 py-2 bg-orange-600/80 rounded-full text-sm border border-orange-400/50">
                          {cardLabel('逆位')}
                        </div>
                      )}
                    </div>
                    <h2 className="text-3xl md:text-4xl font-serif text-orange-100 mb-2 tracking-wide">
                      {drawnCards[0].card.name}
                    </h2>
                    <p className="text-xl md:text-2xl text-orange-200/80 font-light mb-4">
                      {cardName(drawnCards[0].card)}
                    </p>
                    {drawnCards[0].card.number !== undefined && (
                      <p className="text-orange-300/60 text-sm tracking-wider">
                        {cardLabel(drawnCards[0].card.arcana === 'major' ? '大阿爾克那' : '小阿爾克那')} • {language === 'en' ? `Card ${drawnCards[0].card.number}` : `第 ${drawnCards[0].card.number} 號牌`}
                      </p>
                    )}
                  </div>

                  <div className="space-y-6">
                    {drawnCards[0].card.detailedInterpretation ? (
                      <>
                        {!isUnlocked && <div className="bg-slate-800 rounded-xl p-6 border-2 border-orange-400/50">
                          <h3 className="text-orange-100 text-xl font-medium mb-4 tracking-wide flex items-center gap-2">
                            <span className="font-serif text-xl text-orange-400 mr-1 tracking-[0.1em]">{isEnglish ? 'I' : '一'}</span>
                            {cardLabel('牌面核心關鍵字')}（{cardLabel(drawnCards[0].isReversed ? '逆位' : '正位')}）
                          </h3>
                          <div className="flex flex-wrap gap-2 mb-4">
                            {(drawnCards[0].isReversed
                              ? drawnCards[0].card.detailedInterpretation.coreKeywords.reversed
                              : drawnCards[0].card.detailedInterpretation.coreKeywords.upright
                            ).map((keyword, idx) => (
                              <span
                                key={idx}
                                className="px-4 py-2 bg-slate-800/40 border border-orange-300/50 rounded-full text-sm text-orange-100 font-medium"
                              >
                                {keyword}
                              </span>
                            ))}
                          </div>
                          <div className="bg-slate-900/40 rounded-lg p-4 border border-orange-400/30 relative">
                            <p className="text-orange-100/90 leading-relaxed">
                              {getPreviewText(drawnCards[0].isReversed ? drawnCards[0].card.reversedMeaning : drawnCards[0].card.uprightMeaning)}
                            </p>
                            <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-b from-transparent to-slate-900 pointer-events-none rounded-b-lg"></div>
                          </div>
                          <p className="text-orange-200/60 text-xs mt-3">{cardLabel('先看 50% 解讀，登入後查看剩餘 50%；所有牌陣共免費 7 次')}</p>
                        </div>}

                        {!isUnlocked && singleGate.phase === 'loading' && (
                          <div className="text-center text-orange-300/70 py-4 tracking-wider">{cardLabel('解鎖中…')}</div>
                        )}
                        {!isUnlocked && singleGate.phase === 'login_gate' && (
                          <InlineEmailUnlock
                            onUnlocked={handleEmailSubmitted}
                            readingType="tarot_single"
                            theme="dark"
                            cardUnlock={{
                              spread_id: 'tarot_single',
                              card_key: drawnCards[0].preview.card_key,
                              reversed: drawnCards[0].isReversed,
                            }}
                            cardData={{
                              cardName: drawnCards[0].card.name,
                              cardNameChinese: drawnCards[0].card.nameChinese,
                              isReversed: drawnCards[0].isReversed,
                            }}
                          />
                        )}
                        <MembershipGate
                          isOpen={singleGate.showMembership}
                          onClose={() => singleGate.setShowMembership(false)}
                          resumePath="/tarot?spread=single"
                          pendingSingleDraw={drawnCards[0] ? {
                            spread_id: 'tarot_single',
                            card_key: drawnCards[0].preview.card_key,
                            reversed: drawnCards[0].isReversed,
                          } : undefined}
                        />

                        {isUnlocked && (
                          <>
                            <div className="bg-slate-900/30 rounded-xl p-4 border border-orange-400/40">
                              <p className="text-sm font-medium text-orange-300 flex items-center gap-2">
                                <span>✨</span> {cardLabel('完整解析已解鎖')}
                              </p>
                            </div>

                            <div className="bg-slate-900/30 rounded-xl p-6 border border-orange-400/30">
                              <h3 className="text-orange-100 text-lg font-medium mb-3 tracking-wide">
                                {`${cardLabel(drawnCards[0].isReversed ? '逆位' : '正位')} ${cardLabel('完整含義')}`}
                              </h3>
                              <p className="text-orange-100/90 leading-relaxed">
                                {drawnCards[0].isReversed ? drawnCards[0].card.reversedMeaning : drawnCards[0].card.uprightMeaning}
                              </p>
                            </div>

                            <div className="bg-slate-900/30 rounded-xl p-6 border border-orange-500/20">
                              <h3 className="text-orange-300 text-lg font-medium mb-4 tracking-wide flex items-center gap-2">
                                <span className="font-serif text-xl text-orange-400 mr-1 tracking-[0.1em]">{isEnglish ? 'II' : '二'}</span>
                                {cardLabel('能量流動')}
                              </h3>
                              <div className="space-y-3">
                                <div className="flex items-start gap-3">
                                  <span className="text-orange-400 font-bold text-lg">•</span>
                                  <p className="text-orange-100/90 flex-1">
                                    <span className="text-orange-200 font-medium">{cardLabel('方向')}:</span>
                                    <span className="ml-2">{drawnCards[0].card.detailedInterpretation.energyFlow.direction}</span>
                                  </p>
                                </div>
                                <div className="flex items-start gap-3">
                                  <span className="text-orange-400 font-bold text-lg">•</span>
                                  <p className="text-orange-100/90 flex-1">
                                    <span className="text-orange-200 font-medium">{cardLabel('類型')}:</span>
                                    <span className="ml-2">{drawnCards[0].card.detailedInterpretation.energyFlow.type}</span>
                                  </p>
                                </div>
                                <div className="bg-slate-900/40 rounded-lg p-4 mt-3 border border-orange-500/20">
                                  <p className="text-orange-100/80 leading-relaxed text-sm">
                                    {drawnCards[0].card.detailedInterpretation.energyFlow.description}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="bg-slate-900/30 rounded-xl p-6 border border-orange-500/20">
                              <h3 className="text-orange-300 text-lg font-medium mb-4 tracking-wide flex items-center gap-2">
                                <span className="font-serif text-xl text-orange-400 mr-1 tracking-[0.1em]">{isEnglish ? 'III' : '三'}</span>
                                {cardLabel('時機')}
                              </h3>
                              <div className="space-y-3">
                                <div className="flex items-start gap-3">
                                  <span className="text-orange-400 font-bold text-lg">•</span>
                                  <p className="text-orange-100/90 flex-1">
                                    <span className="text-orange-200 font-medium">{cardLabel('速度')}:</span>
                                    <span className="ml-2">{drawnCards[0].card.detailedInterpretation.timing.speed}</span>
                                  </p>
                                </div>
                                <div className="bg-slate-900/40 rounded-lg p-4 mt-3 border border-orange-500/20">
                                  <p className="text-orange-100/80 leading-relaxed text-sm">
                                    {drawnCards[0].card.detailedInterpretation.timing.description}
                                  </p>
                                </div>
                                <p className="text-orange-200/60 text-xs mt-2">可以回答：「多久會發生？」</p>
                              </div>
                            </div>

                            <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-md border-2 border-orange-500/30 rounded-2xl p-6 shadow-xl border-l-2 border-l-red-500/70">
                              <h3 className="text-orange-200 text-lg font-medium mb-4 tracking-wide flex items-center gap-2">
                                <span className="font-serif text-xl text-orange-400 mr-1 tracking-[0.1em]">{isEnglish ? 'IV' : '四'}</span>
                                {cardLabel('建議')}
                              </h3>
                              <div className="bg-slate-900 p-5 border border-orange-500/20">
                                <p className="text-orange-100/90 leading-relaxed">
                                  {drawnCards[0].isReversed
                                    ? drawnCards[0].card.detailedInterpretation.advice.reversed
                                    : drawnCards[0].card.detailedInterpretation.advice.upright
                                  }
                                </p>
                              </div>
                              <p className="text-orange-200/60 text-xs mt-3">{language === 'en' ? 'A practical next step can help turn insight into action.' : '讓洞察回到生活中的可行下一步。'}</p>
                            </div>

                            <div className="bg-gradient-to-br from-orange-900/20 to-orange-900/20 rounded-xl p-6 border border-orange-500/30">
                              <h3 className="text-orange-200 text-lg font-medium mb-4 tracking-wide flex items-center gap-2">
                                <span className="font-serif text-xl text-orange-400 mr-1 tracking-[0.1em]">{isEnglish ? 'V' : '五'}</span>
                                {cardLabel('脈輪 / 能量解讀')}
                              </h3>
                              <div className="space-y-3">
                                <div className="flex items-start gap-3">
                                  <span className="text-orange-400 font-bold text-lg">•</span>
                                  <p className="text-orange-100/90 flex-1">
                                    <span className="text-orange-200 font-medium">{cardLabel('對應脈輪')}:</span>
                                    <span className="ml-2">{drawnCards[0].card.detailedInterpretation.chakra.primary}</span>
                                  </p>
                                </div>
                                <div className="flex items-start gap-3">
                                  <span className="text-orange-400 font-bold text-lg">•</span>
                                  <p className="text-orange-100/90 flex-1">
                                    <span className="text-orange-200 font-medium">{cardLabel('能量問題')}:</span>
                                    <span className="ml-2">{drawnCards[0].card.detailedInterpretation.chakra.issue}</span>
                                  </p>
                                </div>
                                <div className="bg-orange-950/30 rounded-lg p-4 mt-3 border border-orange-500/20">
                                  <p className="text-orange-100/80 leading-relaxed text-sm">
                                    {drawnCards[0].card.detailedInterpretation.chakra.healingNote}
                                  </p>
                                </div>
                              </div>
                              <p className="text-orange-200/60 text-xs mt-3">{language === 'en' ? 'For crystal-healing support, consult a qualified practitioner.' : '如有脈輪或療癒需求，請洽合格專業人士。'}</p>
                            </div>

                            <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-md border-2 border-orange-500/30 rounded-2xl p-6 shadow-xl">
                              <h3 className="text-orange-200 text-lg font-medium mb-4 tracking-wide flex items-center gap-2">
                                <span className="font-serif text-xl text-orange-400 mr-1 tracking-[0.1em]">{isEnglish ? 'VI' : '六'}</span>
                                {cardLabel('高我訊息 / 靈魂提醒')}
                              </h3>
                              <div className="bg-slate-900/40 rounded-lg p-5 border border-orange-500/30">
                                <p className="text-orange-100/90 leading-relaxed italic">
                                  {drawnCards[0].isReversed
                                    ? drawnCards[0].card.detailedInterpretation.soulMessage.reversed
                                    : drawnCards[0].card.detailedInterpretation.soulMessage.upright
                                  }
                                </p>
                              </div>
                              <p className="text-orange-200/60 text-xs mt-3">{language === 'en' ? 'A reflective message to consider.' : '給自己一段靜心思考的訊息。'}</p>
                            </div>

                          </>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="bg-slate-900/30 rounded-xl p-6 border border-orange-500/20 relative">
                          <h3 className="text-orange-300 text-lg font-medium mb-3 tracking-wide">
                            {cardLabel(drawnCards[0].isReversed ? '逆位含義' : '正位含義')}
                          </h3>
                          <p className="leading-relaxed text-orange-100/90">
                            {isUnlocked
                              ? (drawnCards[0].isReversed ? drawnCards[0].card.reversedMeaning : drawnCards[0].card.uprightMeaning)
                              : getPreviewText(drawnCards[0].isReversed ? drawnCards[0].card.reversedMeaning : drawnCards[0].card.uprightMeaning)
                            }
                          </p>
                          {!isUnlocked && (
                            <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-b from-transparent to-slate-900 pointer-events-none rounded-b-lg"></div>
                          )}
                        </div>
                        {!isUnlocked && singleGate.phase === 'loading' && (
                          <div className="text-center text-orange-300/70 py-4 tracking-wider">{cardLabel('解鎖中…')}</div>
                        )}
                        {!isUnlocked && singleGate.phase === 'login_gate' && (
                          <InlineEmailUnlock
                            onUnlocked={handleEmailSubmitted}
                            readingType="tarot_single"
                            theme="dark"
                            cardUnlock={{
                              spread_id: 'tarot_single',
                              card_key: drawnCards[0].preview.card_key,
                              reversed: drawnCards[0].isReversed,
                            }}
                            cardData={{
                              cardName: drawnCards[0].card.name,
                              cardNameChinese: drawnCards[0].card.nameChinese,
                              isReversed: drawnCards[0].isReversed,
                            }}
                          />
                        )}
                      </>
                    )}

                    {!isUnlocked && <TarotCourseCTA language={language} />}
                  </div>
                </div>
              )}

              {spreadType === 'three' && (
                <div className="space-y-8">

                  <div className="text-center mb-8 animate-fade-in">
                    <h2 className="text-3xl font-serif text-orange-100 mb-2">{language === 'en' ? 'Three-Card Reading' : '三張牌陣解讀'}</h2>
                    <p className="text-orange-200/70">{(isEnglish ? ['Past', 'Present', 'Future'] : ['過去', '現在', '未來']).join(' · ')}</p>
                  </div>

                  <>
                    {visibleUnlockError && (
                      <div className="border border-red-500/45 bg-red-500/10 px-4 py-3 mb-5 text-sm text-orange-100 tracking-wide text-center">
                        {visibleUnlockError}
                      </div>
                    )}
                    {!isLocallyUnlocked && (
                      <div className="grid md:grid-cols-3 gap-6">
                        {drawnCards.map((drawn, index) => (
                          <div key={index} className="bg-slate-900 border-2 border-orange-500/40 rounded-2xl p-6 shadow-xl">
                            <h3 className="text-center text-xl font-serif text-orange-200 mb-4">{cardLabel(index === 0 ? '過去' : index === 1 ? '現在' : '未來')}</h3>
                            {drawn.isReversed && <div className="text-center mb-3"><span className="inline-block px-3 py-1 bg-orange-600/80 rounded-full text-xs border border-orange-400/50">{cardLabel('逆位')}</span></div>}
                            <h4 className="text-lg font-serif text-orange-100 text-center mb-2">{cardName(drawn.card)}</h4>
                            <p className="text-sm text-orange-200/60 text-center mb-3">{drawn.card.name}</p>
                            <div className="bg-slate-900/30 rounded-lg p-4 border border-orange-500/20">
                              <p className="text-sm leading-relaxed">
                                {drawn.isReversed ? drawn.card.reversedMeaning : drawn.card.uprightMeaning}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {!isLocallyUnlocked && multiGate.phase === 'loading' && (
                      <div className="text-center text-orange-300/70 py-6 tracking-wider">{cardLabel('解鎖中…')}</div>
                    )}
                    {!isLocallyUnlocked && multiGate.phase === 'login_gate' && (
                      <TarotLoginGate theme="dark" />
                    )}
                    {!isLocallyUnlocked && multiGate.phase === 'paywall' && (
                      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-md border-2 border-orange-400/40 rounded-2xl p-8 text-center shadow-2xl">
                        <div className="flex justify-center mb-4">
                          <div className="w-16 h-16 bg-gradient-to-br from-orange-500/30 to-orange-500/30 rounded-full flex items-center justify-center border-2 border-orange-400/40">
                            <Lock className="w-7 h-7 text-orange-300" />
                          </div>
                        </div>
                        <h3 className="text-2xl font-serif text-orange-100 mb-3 tracking-wide">{cardLabel('解鎖完整三張牌陣解讀')}</h3>
                        <p className="text-orange-200/80 text-base leading-relaxed mb-4 max-w-md mx-auto">
                          {language === 'en' ? 'Explore how the past, present, and future cards connect, and consider the patterns that may shape your next step.' : '過去、現在、未來三張牌的深度靈魂訊息，幫助你看見完整的能量流動。'}
                        </p>
                        <OraclePricingPlans spreadId="tarot_three" onSingleCheckout={handleCheckout} singleLoading={isCheckingOut} error={unlockError} />
                      </div>
                    )}
                    {isLocallyUnlocked && (
                      <div className="space-y-8">
                        <BundleCreditStatus spreadId="tarot_three" remaining={multiGate.bundleRemaining} />
                        <div className="grid md:grid-cols-3 gap-6">
                          {drawnCards.map((drawn, index) => (
                            <div key={index} className={`bg-slate-900 border-2 border-orange-500/40 rounded-2xl p-6 shadow-xl transition-all duration-500 ${drawn.revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
                              <h3 className="text-center text-xl font-serif text-orange-200 mb-4">{cardLabel(index === 0 ? '過去' : index === 1 ? '現在' : '未來')}</h3>
                              {drawn.isReversed && <div className="text-center mb-3"><span className="inline-block px-3 py-1 bg-orange-600/80 rounded-full text-xs border border-orange-400/50">{cardLabel('逆位')}</span></div>}
                              <h4 className="text-lg font-serif text-orange-100 text-center mb-2">{cardName(drawn.card)}</h4>
                              <p className="text-sm text-orange-200/60 text-center mb-3">{drawn.card.name}</p>
                              <div className="bg-slate-900/30 rounded-lg p-4 border border-orange-500/20">
                                <p className="text-sm leading-relaxed">{drawn.isReversed ? drawn.card.reversedMeaning : drawn.card.uprightMeaning}</p>
                              </div>
                            </div>
                          ))}
                        </div>

                        {allCardsRevealed && (
                          <div className="bg-slate-900 border-2 border-orange-500/40 rounded-3xl p-8 shadow-2xl">
                            <h3 className="text-2xl font-serif text-orange-100 mb-6 text-center">{cardLabel('整體解讀')}</h3>
                            <div className="space-y-6">
                              <div className="bg-slate-900/30 rounded-xl p-6 border border-orange-500/20">
                                <h4 className="text-orange-200 font-semibold mb-3">{cardLabel('時間軸能量流動')}</h4>
                                <p className="text-orange-100/90 leading-relaxed mb-4">
                                  {isEnglish
                                    ? `The movement from past to future highlights a meaningful transition. Lessons represented by ${cardName(drawnCards[0].card)} may be shaping your present perspective through ${cardName(drawnCards[1].card)}, while ${cardName(drawnCards[2].card)} offers a perspective to consider as you move forward.`
                                    : `從過去到未來的能量流動顯示了你生命的重要轉折。過去的${drawnCards[0].card.nameChinese}帶來的經驗與學習，正在現在的${drawnCards[1].card.nameChinese}中展現，而未來的${drawnCards[2].card.nameChinese}則指引著你前進的方向。`}
                                </p>
                                <p className="text-orange-100/90 leading-relaxed">{isEnglish
                                  ? 'Together, these cards form a story to reflect on: what you can learn from the past, how you might respond in the present, and what possibilities you want to make room for.'
                                  : '這三張牌共同訴說著一個完整的故事，提醒你如何從過去的經驗中學習，在當下做出最佳選擇，並為未來創造你想要的可能性。'}</p>
                              </div>
                              <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-md border-2 border-orange-500/30 rounded-2xl p-6 shadow-xl">
                                <h4 className="text-orange-200 font-semibold mb-3">{cardLabel('行動建議')}</h4>
                                <p className="text-orange-100/90 leading-relaxed">{language === 'en' ? 'Accept what the past has taught you, stay present with your choices, and remain open to what may come. Let these three perspectives inform the way you move forward.' : '接納過去的自己，活在當下的覺知中，同時保持對未來的開放態度。讓這三個時間點的智慧在你心中整合，引導你走向更完整的自己。'}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    </>
                </div>
              )}

              {spreadType === 'pastlife' && (
                <div className="space-y-10 animate-fade-in">
                  <div className="text-center mb-8">
                    <h2 className="text-3xl md:text-4xl font-serif text-orange-100 mb-3 tracking-wide">{cardLabel('前世因果解鎖陣')}</h2>
                    <p className="text-orange-200/80 text-lg leading-relaxed max-w-3xl mx-auto">
                      {isEnglish
                        ? <>Use this spread as a reflective exploration of recurring themes and personal meaning.<br />The cards offer prompts for self-inquiry, not factual proof of past lives.</>
                        : <>你的靈魂記得所有的故事。<br/>這些牌卡將為你揭開前世今生的因果連結，帶你走向真正的釋放與療癒。</>}
                    </p>
                  </div>

                  <>
                    {visibleUnlockError && (
                      <div className="border border-red-500/45 bg-red-500/10 px-4 py-3 mb-5 text-sm text-orange-100 tracking-wide text-center">
                        {visibleUnlockError}
                      </div>
                    )}
                    {!isLocallyUnlocked && (
                      <div className="space-y-6">
                        {drawnCards.slice(0, 7).map((drawn, index) => {
                          const cardMeaning = drawn.isReversed ? drawn.card.reversedMeaning : drawn.card.uprightMeaning;
                          const interpretationText = pastLifeReading(index, cardMeaning);
                          return (
                            <div key={index} className="bg-slate-900 border-2 border-orange-500/40 rounded-3xl p-6 md:p-8 shadow-2xl">
                              <div className="flex flex-col md:flex-row gap-6">
                                <div className="md:w-1/3">
                                  <div className="flex items-center gap-3 mb-4">
                                    <span className="flex items-center justify-center w-12 h-12 bg-orange-600/50 rounded-full text-xl font-bold border-2 border-orange-400/50">{index + 1}</span>
                                    <div><h3 className="text-xl font-serif text-orange-100">{pastLifePosition(index)}</h3><p className="text-sm text-orange-200/60">{isEnglish ? pastLifePosition(index) : drawn.position}</p></div>
                                  </div>
                                  <div className="bg-slate-900/40 rounded-xl p-4 border border-orange-500/30">
                                    {drawn.isReversed && <div className="text-center mb-2"><span className="inline-block px-3 py-1 bg-orange-600/80 rounded-full text-xs border border-orange-400/50">{cardLabel('逆位')}</span></div>}
                                    <h4 className="text-lg font-serif text-orange-100 mb-1 text-center">{cardName(drawn.card)}</h4>
                                    <p className="text-xs text-orange-200/60 text-center">{drawn.card.name}</p>
                                  </div>
                                </div>
                                <div className="md:w-2/3">
                                  <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-md border-2 border-orange-500/30 rounded-2xl p-6 shadow-xl">
                                    <h4 className="text-orange-200 text-lg font-medium mb-4">{isEnglish ? 'Reflection (Preview)' : '靈魂訊息（預覽）'}</h4>
                                    <p className="text-orange-100/90 leading-relaxed">{interpretationText.slice(0, Math.floor(interpretationText.length * 0.3)) + '...'}</p>
                                    <p className="mt-3 text-[0.65rem] text-orange-300/70 tracking-wide text-center">
                                      {isEnglish ? '30% preview — unlock to read the full interpretation' : '前 30% 預覽 — 解鎖看完整解讀'}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {!isLocallyUnlocked && multiGate.phase === 'loading' && (
                      <div className="text-center text-orange-300/70 py-6 tracking-wider">{cardLabel('解鎖中…')}</div>
                    )}
                    {!isLocallyUnlocked && multiGate.phase === 'login_gate' && (
                      <TarotLoginGate theme="dark" />
                    )}
                    {!isLocallyUnlocked && multiGate.phase === 'paywall' && (
                      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-md border-2 border-orange-400/40 rounded-2xl p-8 text-center shadow-2xl">
                        <div className="flex justify-center mb-4">
                          <div className="w-16 h-16 bg-gradient-to-br from-orange-500/30 to-orange-500/30 rounded-full flex items-center justify-center border-2 border-orange-400/40">
                            <Lock className="w-7 h-7 text-orange-300" />
                          </div>
                        </div>
                        <h3 className="text-2xl font-serif text-orange-100 mb-3 tracking-wide">{isEnglish ? 'Unlock the Full Past-Life Pattern Reading' : '解鎖完整前世因果解讀'}</h3>
                        <p className="text-orange-200/80 text-base leading-relaxed mb-4 max-w-md mx-auto">
                          {isEnglish ? 'Explore seven reflective prompts about recurring themes, personal history, and possible ways to move forward.' : '七張牌揭開前世今生的因果連結，帶你走向真正的釋放與療癒。'}
                        </p>
                        <OraclePricingPlans spreadId="tarot_pastlife" onSingleCheckout={handleCheckout} singleLoading={isCheckingOut} error={unlockError} />
                      </div>
                    )}
                    {isLocallyUnlocked && (
                      <div className="space-y-6">
                        <BundleCreditStatus spreadId="tarot_pastlife" remaining={multiGate.bundleRemaining} />
                        {drawnCards.map((drawn, index) => {
                          const cardMeaning = drawn.isReversed ? drawn.card.reversedMeaning : drawn.card.uprightMeaning;
                          const interpretationText = pastLifeReading(index, cardMeaning);
                          const hook = pastLifeHook(index);
                          return (
                            <div key={index} className={`bg-slate-900 border-2 border-orange-500/40 rounded-3xl p-6 md:p-8 shadow-2xl transition-all duration-500 ${drawn.revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
                              <div className="flex flex-col md:flex-row gap-6">
                                <div className="md:w-1/3">
                                  <div className="flex items-center gap-3 mb-4">
                                    <span className="flex items-center justify-center w-12 h-12 bg-orange-600/50 rounded-full text-xl font-bold border-2 border-orange-400/50">{index + 1}</span>
                                    <div><h3 className="text-xl font-serif text-orange-100">{pastLifePosition(index)}</h3><p className="text-sm text-orange-200/60">{isEnglish ? pastLifePosition(index) : drawn.position}</p></div>
                                  </div>
                                  <div className="bg-slate-900/40 rounded-xl p-4 border border-orange-500/30">
                                    {drawn.isReversed && <div className="text-center mb-2"><span className="inline-block px-3 py-1 bg-orange-600/80 rounded-full text-xs border border-orange-400/50">{cardLabel('逆位')}</span></div>}
                                    <h4 className="text-lg font-serif text-orange-100 mb-1 text-center">{cardName(drawn.card)}</h4>
                                    <p className="text-xs text-orange-200/60 text-center">{drawn.card.name}</p>
                                  </div>
                                </div>
                                <div className="md:w-2/3">
                                  {hook && <div className="mb-4 bg-slate-800 rounded-xl p-4 border-2 border-orange-400/50"><p className="text-orange-100 font-medium leading-relaxed">{hook}</p></div>}
                                  <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-md border-2 border-orange-500/30 rounded-2xl p-6 shadow-xl">
                                    <h4 className="text-orange-200 text-lg font-medium mb-4 flex items-center gap-2"><span className="text-2xl">{index + 1}</span><span>{isEnglish ? 'Reflection' : '靈魂訊息'}</span></h4>
                                    <div className="prose prose-invert max-w-none">
                                      {interpretationText.split('\n\n').map((paragraph, pIndex) => (
                                        <p key={pIndex} className="text-orange-100/90 leading-relaxed mb-4 last:mb-0">{paragraph}</p>
                                      ))}
                                    </div>
                                  </div>
                                  {index === 6 && <div className="mt-4 bg-slate-800/60 rounded-xl p-5 border-2 border-orange-400/40"><p className="text-orange-100 leading-relaxed text-sm">{isEnglish
                                    ? 'Reflection: If this theme resonates, consider what support or small, practical change could help you move forward at your own pace.'
                                    : <><span className="font-semibold text-orange-200">💫 療癒提醒：</span>如果這段解讀讓你深有感觸，代表這股能量確實影響著你。我可以幫你進一步做能量調整，加速這段因果的釋放。當能量被釋放，你的人生會開始出現不同的選擇。</>}</p></div>}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    </>
                </div>
              )}

              {spreadType === 'celtic' && (
                <div className="space-y-8">
                  <div className="text-center mb-8 animate-fade-in">
                    <h2 className="text-3xl font-serif text-orange-100 mb-2">{isEnglish ? 'Celtic Cross Spread' : '凱爾特十字牌陣'}</h2>
                    <p className="text-orange-200/70">{isEnglish ? 'A broader, ten-card perspective' : '深度全面的生命解讀'}</p>
                  </div>

                  <>
                    {visibleUnlockError && (
                      <div className="border border-red-500/45 bg-red-500/10 px-4 py-3 mb-5 text-sm text-orange-100 tracking-wide text-center">
                        {visibleUnlockError}
                      </div>
                    )}
                    {!isLocallyUnlocked && (
                      <div className="space-y-6">
                        <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-md border-2 border-orange-500/30 rounded-2xl p-6 shadow-xl">
                          <h3 className="text-orange-200 text-lg font-medium mb-4 flex items-center gap-2">
                            <Sparkles className="w-5 h-5" />
                            {isEnglish ? 'A Note on This Reading' : '解牌閱讀小提醒'}
                          </h3>
                          <div className="space-y-3 text-orange-100/90 text-sm leading-relaxed">
                            <p className="flex items-start gap-2">
                              <span className="text-orange-400 mt-1 flex-shrink-0">•</span>
                              <span>{isEnglish
                                ? <><strong className="text-orange-200">Cards 1, 5, and 10</strong> offer three key perspectives: your current position, inner focus, and possible direction.</>
                                : <><strong className="text-orange-200">第 1、5、10 張牌</strong> 是這次占卜的三個主軸，它們幫助你看清現在的位置、內在期待，以及整體走向。</>}</span>
                            </p>
                            <p className="flex items-start gap-2">
                              <span className="text-orange-400 mt-1 flex-shrink-0">•</span>
                              <span>{isEnglish
                                ? <><strong className="text-orange-200">Card 2</strong> represents a significant influence. It may feel like an obstacle or reveal an overlooked source of momentum.</>
                                : <><strong className="text-orange-200">第 2 張牌</strong> 顯示影響你最深的能量干擾點，可能是阻礙，也可能是你尚未意識到的關鍵推力。</>}</span>
                            </p>
                            <p className="flex items-start gap-2">
                              <span className="text-orange-400 mt-1 flex-shrink-0">•</span>
                              <span>{isEnglish
                                ? <><strong className="text-orange-200">Card 3</strong> can offer a useful perspective on underlying influences that may be easy to miss.</>
                                : <><strong className="text-orange-200">第 3 張牌</strong> 往往是最容易被忽略，卻最接近事情真正原因的一張牌。</>}</span>
                            </p>
                          </div>
                        </div>
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {drawnCards.slice(0, CELTIC_CROSS_POSITIONS.length).map((drawn, index) => {
                            return (
                              <div key={index} className="bg-slate-900 border-2 border-orange-500/40 rounded-2xl p-6 shadow-xl">
                                <div className="flex items-center gap-2 mb-4">
                                  <span className="flex items-center justify-center w-8 h-8 bg-orange-600/50 rounded-full text-sm font-bold border border-orange-400/50">{index + 1}</span>
                                  <h3 className="text-lg font-serif text-orange-200">{celticPosition(index)}</h3>
                                </div>
                                {drawn.isReversed && (
                                  <div className="text-center mb-3">
                                    <span className="inline-block px-3 py-1 bg-orange-600/80 rounded-full text-xs border border-orange-400/50">{cardLabel('逆位')}</span>
                                  </div>
                                )}
                                <h4 className="text-base font-serif text-orange-100 text-center mb-1">{cardName(drawn.card)}</h4>
                                <p className="text-xs text-orange-200/60 text-center mb-3">{drawn.card.name}</p>
                                <div className="bg-slate-900/30 rounded-lg p-3 border border-orange-500/20">
                                  <p className="text-xs leading-relaxed">
                                    {drawn.isReversed ? drawn.card.reversedMeaning : drawn.card.uprightMeaning}
                                  </p>
                                  <p className="mt-3 text-[0.65rem] text-orange-300/70 tracking-wide text-center">
                                    {isEnglish ? '30% preview — unlock to read the full interpretation' : '前 30% 預覽 — 解鎖看完整解讀'}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {!isLocallyUnlocked && multiGate.phase === 'loading' && (
                      <div className="text-center text-orange-300/70 py-6 tracking-wider">{cardLabel('解鎖中…')}</div>
                    )}
                    {!isLocallyUnlocked && multiGate.phase === 'login_gate' && (
                      <TarotLoginGate theme="dark" />
                    )}
                    {!isLocallyUnlocked && multiGate.phase === 'paywall' && (
                      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-md border-2 border-orange-400/40 rounded-2xl p-8 text-center shadow-2xl">
                        <div className="flex justify-center mb-4">
                          <div className="w-16 h-16 bg-gradient-to-br from-orange-500/30 to-orange-500/30 rounded-full flex items-center justify-center border-2 border-orange-400/40">
                            <Lock className="w-7 h-7 text-orange-300" />
                          </div>
                        </div>
                        <h3 className="text-2xl font-serif text-orange-100 mb-3 tracking-wide">{isEnglish ? 'Unlock the Full Celtic Cross Reading' : '解鎖凱爾特十字完整解讀'}</h3>
                        <p className="text-orange-200/80 text-base leading-relaxed mb-4 max-w-md mx-auto">
                          {isEnglish ? 'Explore how ten cards offer different perspectives on your circumstances, influences, and possible next steps.' : '十張牌的深度生命解析，帶你看見全面的能量格局與行動方向。'}
                        </p>
                        <OraclePricingPlans spreadId="tarot_celtic" onSingleCheckout={handleCheckout} singleLoading={isCheckingOut} error={unlockError} />
                      </div>
                    )}
                    {isLocallyUnlocked && (
                      <div className="space-y-6">
                        <BundleCreditStatus spreadId="tarot_celtic" remaining={multiGate.bundleRemaining} />
                        <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-md border-2 border-orange-500/30 rounded-2xl p-6 shadow-xl">
                          <h3 className="text-orange-200 text-lg font-medium mb-4 flex items-center gap-2">
                            <Sparkles className="w-5 h-5" />
                            {isEnglish ? 'A Note on This Reading' : '解牌閱讀小提醒'}
                          </h3>
                          <div className="space-y-3 text-orange-100/90 text-sm leading-relaxed">
                            <p className="flex items-start gap-2">
                              <span className="text-orange-400 mt-1 flex-shrink-0">•</span>
                              <span>{isEnglish
                                ? <><strong className="text-orange-200">Cards 1, 5, and 10</strong> offer three key perspectives: your current position, inner focus, and possible direction.</>
                                : <><strong className="text-orange-200">第 1、5、10 張牌</strong> 是這次占卜的三個主軸，它們幫助你看清現在的位置、內在期待，以及整體走向。</>}</span>
                            </p>
                            <p className="flex items-start gap-2">
                              <span className="text-orange-400 mt-1 flex-shrink-0">•</span>
                              <span>{isEnglish
                                ? <><strong className="text-orange-200">Card 2</strong> represents a significant influence. It may feel like an obstacle or reveal an overlooked source of momentum.</>
                                : <><strong className="text-orange-200">第 2 張牌</strong> 顯示影響你最深的能量干擾點，可能是阻礙，也可能是你尚未意識到的關鍵推力。</>}</span>
                            </p>
                            <p className="flex items-start gap-2">
                              <span className="text-orange-400 mt-1 flex-shrink-0">•</span>
                              <span>{isEnglish
                                ? <><strong className="text-orange-200">Card 3</strong> can offer a useful perspective on underlying influences that may be easy to miss.</>
                                : <><strong className="text-orange-200">第 3 張牌</strong> 往往是最容易被忽略，卻最接近事情真正原因的一張牌。</>}</span>
                            </p>
                            <p className="flex items-start gap-2">
                              <span className="text-orange-400 mt-1 flex-shrink-0">•</span>
                              <span>{isEnglish
                                ? <><strong className="text-orange-200">Card 10</strong> suggests a possible outcome based on current circumstances, not a fixed or inevitable fate.</>
                                : <><strong className="text-orange-200">第 10 張牌</strong> 顯示的是目前狀態下的發展趨勢，並不是固定不變的命運結果。</>}</span>
                            </p>
                          </div>
                        </div>
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {drawnCards.map((drawn, index) => {
                            return (
                              <div key={index} className={`bg-slate-900 border-2 border-orange-500/40 rounded-2xl p-6 shadow-xl transition-all duration-500 ${drawn.revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
                                <div className="flex items-center gap-2 mb-4">
                                  <span className="flex items-center justify-center w-8 h-8 bg-orange-600/50 rounded-full text-sm font-bold border border-orange-400/50">{index + 1}</span>
                                  <h3 className="text-lg font-serif text-orange-200">{celticPosition(index)}</h3>
                                </div>
                                {drawn.isReversed && (
                                  <div className="text-center mb-3">
                                    <span className="inline-block px-3 py-1 bg-orange-600/80 rounded-full text-xs border border-orange-400/50">{cardLabel('逆位')}</span>
                                  </div>
                                )}
                                <h4 className="text-base font-serif text-orange-100 text-center mb-1">{cardName(drawn.card)}</h4>
                                <p className="text-xs text-orange-200/60 text-center mb-3">{drawn.card.name}</p>
                                <div className="bg-slate-900/30 rounded-lg p-3 border border-orange-500/20">
                                  <p className="text-xs leading-relaxed">
                                    {drawn.isReversed ? drawn.card.reversedMeaning : drawn.card.uprightMeaning}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {allCardsRevealed && (
                          <div className="bg-slate-900 border-2 border-orange-500/40 rounded-3xl p-8 shadow-2xl mt-4">
                            <h3 className="text-2xl font-serif text-orange-100 mb-6 text-center">{isEnglish ? 'Overall Reading Summary' : '整體解讀總結'}</h3>
                            <div className="space-y-6">
                              <div className="bg-slate-900/30 rounded-xl p-6 border border-orange-500/20">
                                <h4 className="text-orange-200 font-semibold mb-3">{isEnglish ? 'A Wider View' : '生命全貌解析'}</h4>
                                <p className="text-orange-100/90 leading-relaxed mb-4">
                                  {isEnglish
                                    ? `Together, these ten cards provide a set of perspectives on your current circumstances. ${cardName(drawnCards[0].card)} reflects where you may be now, ${cardName(drawnCards[1].card)} points to a challenge, and ${cardName(drawnCards[2].card)} invites reflection on underlying influences. ${cardName(drawnCards[9].card)} offers one possible outcome to consider.`
                                    : `十張牌共同編織出你生命狀態的完整圖像。當前的${drawnCards[0].card.nameChinese}顯示你所處的位置，而${drawnCards[1].card.nameChinese}揭示了你面臨的挑戰。根源的${drawnCards[2].card.nameChinese}指出了一切的起點，而最終的${drawnCards[9].card.nameChinese}則預示著可能的結果。`}
                                </p>
                                <p className="text-orange-100/90 leading-relaxed">
                                  {isEnglish
                                    ? 'This spread does not determine what will happen. It offers themes to reflect on while recognizing that your choices and circumstances can shape what comes next.'
                                    : '這個牌陣不僅回答你的問題，更展現了問題背後的深層結構。它提醒你，每個當下都是過去累積與未來創造的交會點，而你永遠擁有選擇的力量。'}
                                </p>
                              </div>
                              <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-md border-2 border-orange-500/30 rounded-2xl p-6 shadow-xl">
                                <h4 className="text-orange-200 font-semibold mb-3">{isEnglish ? 'Reflection Prompts' : '行動建議'}</h4>
                                <p className="text-orange-100/90 leading-relaxed">
                                  {isEnglish
                                    ? 'Consider the perspectives offered by cards 1, 5, and 10, then reflect on the challenge in card 2 and the underlying influence in card 3. Use what feels relevant to choose a practical next step.'
                                    : '重視第1、5、10張牌的訊息，它們是你的三個主軸。同時深入理解第2張牌揭示的挑戰，以及第3張牌指出的根源。當你整合這些智慧，你將看見更清晰的道路。'}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    </>
                </div>
              )}

              {(() => {
                const recommendation = getRelatedServiceRecommendation({
                  deckId: 'tarot',
                  spreadId: SPREAD_IDS[spreadType],
                  question: searchParams.get('question') || '',
                  resultText: drawnCards.map(d => `${d.card.nameChinese} ${d.card.uprightMeaning} ${d.card.reversedMeaning}`).join(' '),
                  cards: drawnCards.map(d => ({ name: d.card.name, nameChinese: d.card.nameChinese, preview: { keywords: d.card.keywords } })),
                });
                return <section className="mx-auto mt-6 max-w-4xl rounded-2xl border border-violet-300/25 bg-slate-900/70 p-5 shadow-lg backdrop-blur-md sm:p-6" aria-label="相關服務推薦">
                  <p className="text-xs tracking-[0.16em] text-violet-200/85">給你的下一步</p>
                  <h2 className="mt-2 text-xl font-serif text-white sm:text-2xl">{recommendation.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-purple-100/80">{recommendation.description}</p>
                  <p className="mt-2 text-xs text-amber-200/80">{recommendation.reason}</p>
                  <Link to={recommendation.href} className="mt-4 inline-flex rounded-xl bg-gradient-to-r from-violet-500 to-amber-400 px-4 py-3 text-sm font-semibold text-white transition hover:brightness-110">{recommendation.cta}</Link>
                </section>;
              })()}

              <TarotServiceRecommendation language={language} cards={drawnCards} spreadId={SPREAD_IDS[spreadType]} question={searchParams.get('question') ?? ''} />

              <ShareReadingSection
                language={language}
                deckId="tarot"
                deckName={isEnglish ? 'Rider–Waite Tarot' : '偉特塔羅'}
                spreadName={(isEnglish
                  ? { single: 'Single-Card Spread', three: 'Three-Card Spread', celtic: 'Celtic Cross', pastlife: 'Past-Life Pattern Spread' }
                  : { single: '單張牌陣', three: '三張牌陣', celtic: '凱爾特十字陣', pastlife: '前世因果解鎖陣' })[spreadType]}
                cards={drawnCards.map((drawn, index) => ({
                  cardKey: drawn.preview.card_key,
                  name: `${cardName(drawn.card)}${drawn.isReversed ? (isEnglish ? ' (Reversed)' : '（逆位）') : (isEnglish ? ' (Upright)' : '（正位）')}`,
                  position: spreadType === 'three'
                    ? (isEnglish ? ['Past', 'Present', 'Future'][index] : ['過去', '現在', '未來'][index])
                    : spreadType === 'celtic' ? celticPosition(index)
                      : spreadType === 'pastlife' ? pastLifePosition(index) : undefined,
                }))}
                summary={drawnCards[0]?.isReversed
                  ? drawnCards[0]?.preview.reversed_excerpt || (isEnglish ? 'Take a moment to slow down and notice what you may need.' : '宇宙邀請你放慢腳步，重新看見內在真正的需要。')
                  : drawnCards[0]?.preview.upright_excerpt || (isEnglish ? 'Consider which direction feels most meaningful to you now.' : '宇宙正在為你照亮眼前最重要的方向。')}
                deepAnalysis={{
                  deckId: 'tarot',
                  spreadId: SPREAD_IDS[spreadType],
                  hasFullAccess: spreadType === 'single' ? isUnlocked : isLocallyUnlocked,
                  resultComplete: allCardsRevealed && (spreadType === 'single' ? isUnlocked : isLocallyUnlocked),
                }}
              />

              <TarotCourseCTA language={language} />

              <div className="flex justify-center gap-4 animate-fade-in">
                <button
                  onClick={resetDraw}
                  className="group flex items-center gap-2 px-8 py-4 bg-slate-800 hover:bg-slate-700 border border-orange-500/40 rounded-xl transition-all duration-300 hover:scale-105"
                >
                  <RotateCcw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
                  <span className="tracking-wide">{isEnglish ? 'Draw Again' : '重新抽牌'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>

      <ReviewHomeSection source="tarot" />

      <CrystalGridPromoModal show={showModal} onClose={handleClose} />
      <CrystalReminderBar isVisible={showReminder} onClose={handleReminderClose} />
    </div>
  );
}

function TarotServiceRecommendation({ language, cards, spreadId, question }: { language: 'zh-Hant' | 'en'; cards: DrawnCard[]; spreadId: string; question: string }) {
  const recommendation = getRelatedServiceRecommendation({
    spreadId,
    question,
    cards: cards.map(card => ({ name: card.card.name, nameChinese: card.card.nameChinese, preview: { keywords: card.preview.preview?.keywords ?? [] } })),
    resultText: cards.map(card => `${card.card.uprightMeaning} ${card.card.reversedMeaning}`).join(' '),
  });
  const isEnglish = language === 'en';
  return <section className="mt-6 rounded-2xl border border-violet-300/25 bg-gradient-to-br from-violet-950/70 to-slate-950/80 p-5 shadow-lg sm:p-6" aria-label={isEnglish ? 'Your next step' : '給你的下一步'}>
    <span className="inline-flex rounded-full bg-amber-300/15 px-3 py-1 text-xs tracking-wider text-amber-200">{isEnglish ? 'RECOMMENDED NEXT STEP' : '給你的下一步'}</span>
    <h2 className="mt-3 text-xl font-serif text-white sm:text-2xl">{isEnglish ? recommendation.title : recommendation.title}</h2>
    <p className="mt-2 text-sm leading-relaxed text-violet-100/85">{isEnglish ? 'A practical next step based on the themes in this reading.' : recommendation.description}</p>
    <p className="mt-3 text-xs text-amber-100/75">{isEnglish ? 'Why this may help: ' : '推薦原因：'}{recommendation.reason}</p>
    <Link to={recommendation.href} className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110">{isEnglish ? 'Explore this next step →' : recommendation.cta}</Link>
  </section>;
}

function EgyptianMeditationRecommendation({ language }: { language: 'zh-Hant' | 'en' }) {
  const isEnglish = language === 'en';
  const meditationUrl = '/meditation?source=tarot&mood=';
  const cards = [
    {
      label: isEnglish ? 'Scenario A · Release tension' : '情境 A｜釋放緊繃與情緒沉澱',
      title: isEnglish ? 'Clear the noise and settle your energy' : '清理雜訊，安穩此刻的氣場',
      body: isEnglish ? 'When thoughts feel crowded or energy is running low, take ten minutes with one deity-guided meditation and let the pressure settle.' : '牌面顯示近期能量消耗較快，腦中容易反覆推演或感到疲憊。花 10 分鐘進行單一神祇引導冥想，先讓緊繃的情緒與思緒沉澱下來。',
      mood: 'calm',
      cta: isEnglish ? '🎧 Try a free 10-minute meditation' : '🎧 免費試聽 10 分鐘冥想',
    },
    {
      label: isEnglish ? 'Scenario B · Find clarity' : '情境 B｜釐清方向與內在定錨',
      title: isEnglish ? 'Return to your centre and see the next step' : '回到內在中心，看清下一步',
      body: isEnglish ? 'When choices multiply, pause for ten minutes with an Egyptian deity frequency to reconnect with your intuition and rhythm.' : '當外在選項很多或局勢尚未明朗時，急著往前衝反而容易走岔。花 10 分鐘與古埃及神祇頻率共振，校準直覺與內在節奏。',
      mood: 'clarity',
      cta: isEnglish ? '🎧 Visit the free meditation preview' : '🎧 前往冥想免費試聽頁',
    },
  ];
  return (
    <section className="mt-6 rounded-2xl border border-amber-400/25 bg-slate-900/70 p-5 shadow-lg backdrop-blur-md sm:p-6" aria-label={isEnglish ? 'Egyptian deity meditation recommendation' : '埃及十神冥想引導推薦'}>
      <p className="text-xs tracking-[0.16em] text-amber-200/85">ENERGY ALIGNMENT｜{isEnglish ? '10-minute energy reset after your reading' : '抽完牌後的 10 分鐘能量校準'}</p>
      <h2 className="mt-2 text-xl font-serif text-white sm:text-2xl">{isEnglish ? 'Before you decide, give yourself ten quiet minutes' : '先別急著做決定，給自己 10 分鐘靜下來'}</h2>
      <p className="mt-2 text-sm leading-relaxed text-purple-100/80">{isEnglish ? 'Each of the ten Egyptian deities has an independent 10-minute guided meditation—not one continuous story. Choose the one that feels most relevant today:' : '10 位古埃及神祇各自為獨立的 10 分鐘引導冥想，並非單一連續劇情；依你此刻的狀態挑選一段免費試聽：'}</p>
      <p className="mt-2 text-sm text-amber-200">{isEnglish ? 'Automatic recommendation: Isis or Hathor · 10-minute independent meditation' : '自動推薦：艾希斯或哈索爾 10 分鐘獨立冥想'}</p>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {cards.map((card) => (
          <article key={card.mood} className="flex h-full flex-col justify-between rounded-xl border border-white/10 bg-slate-950/45 p-4">
            <div>
              <span className="inline-flex rounded-full bg-purple-400/15 px-3 py-1 text-xs text-amber-200">{card.label}</span>
              <h3 className="mt-3 text-lg font-semibold text-white">{card.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300/85">{card.body}</p>
            </div>
            <div>
              <p className="mt-4 text-xs text-purple-200/70">{isEnglish ? 'Recommended: independent 10-minute deity-guided audio (choose freely)' : '推薦體驗：獨立 10 分鐘神祇引導音頻（自由挑選對應神祇）'}</p>
              <Link to={`${meditationUrl}${card.mood}`} className="mt-4 flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-violet-500 to-amber-400 px-3 text-sm font-semibold text-white transition hover:brightness-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-amber-200/80">{card.cta}</Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function DeckSigil() {
  return (
    <svg viewBox="-30 -30 60 60" className="w-20 h-20 sm:w-24 sm:h-24" stroke="currentColor" fill="none">
      <circle r="27" strokeWidth="0.7" />
      <circle r="22" strokeWidth="0.4" opacity="0.5" strokeDasharray="0.4 1.5" />
      <path d="M 0 -17 L 14.7 8.5 L -14.7 8.5 Z" strokeWidth="1" />
      <path d="M 0 17 L -14.7 -8.5 L 14.7 -8.5 Z" strokeWidth="1" />
      <circle r="2" fill="currentColor" />
    </svg>
  );
}

export default TarotPage;
