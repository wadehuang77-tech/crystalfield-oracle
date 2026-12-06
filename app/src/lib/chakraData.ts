export type ChakraKey =
  | 'root'
  | 'sacral'
  | 'solar'
  | 'heart'
  | 'throat'
  | 'third_eye'
  | 'crown';

export interface QuizOption {
  label: string;
  score: number; // 1: 狀態穩定, 2: 輕微波動, 3: 明顯卡頓, 4: 急需平衡
}

export interface ChakraQuestion {
  id: string;
  chakra: ChakraKey;
  chakraLabel: string;
  question: string;
  subtitle: string;
  options: QuizOption[];
}

export interface BraceletRecipe {
  recipeName: string;
  mainStone: {
    name: string;
    role: string;
    reason: string;
  };
  supportStone: {
    name: string;
    role: string;
    reason: string;
  };
  bridgeStone: {
    name: string;
    role: string;
  };
  wearingTip: string;
  cleansingTip: string;
}

export interface ChakraProfile {
  key: ChakraKey;
  name: string;
  sanskrit: string;
  colorHex: string;
  accentBg: string;
  element: string;
  theme: string;
  imbalanceSign: string;
  guidance: string;
  recipe: BraceletRecipe;
}

export const CHAKRA_QUESTIONS: ChakraQuestion[] = [
  {
    id: 'q1-root',
    chakra: 'root',
    chakraLabel: '海底輪',
    question: '面對工作變動、財務支出或生活節奏加快時，你的身體與內在最常出現哪種反應？',
    subtitle: '覺察你的立足點、安全感與日常體力根基',
    options: [
      { label: '步伐穩健，即使有變動也能冷靜處理與安排', score: 1 },
      { label: '偶爾感到一點緊繃，但休息一晚就能恢復', score: 2 },
      { label: '容易擔憂金錢或未來，身體常覺得沈重、想睡或肩頸僵硬', score: 3 },
      { label: '常有漂浮感、缺乏安全感，對未知容易產生焦慮與防備', score: 4 },
    ],
  },
  {
    id: 'q2-sacral',
    chakra: 'sacral',
    chakraLabel: '臍輪',
    question: '在親密關係、人際界線與享受生活這件事上，你最近的感覺如何？',
    subtitle: '感受情感流動、創造靈感與對愉悅的接納度',
    options: [
      { label: '能自在享受生活美好，也能清楚守住自己的界線', score: 1 },
      { label: '靈感時多時少，偶爾覺得生活少了點新鮮感', score: 2 },
      { label: '情緒容易受他人影響，或對某些邀約感到勉強卻不好意思拒絕', score: 3 },
      { label: '感到情感乾涸、創造力卡住，或對親密與享受有壓抑感', score: 4 },
    ],
  },
  {
    id: 'q3-solar',
    chakra: 'solar',
    chakraLabel: '太陽神經叢',
    question: '當需要做決定、爭取機會或承擔主導角色時，你內心的能量狀態是？',
    subtitle: '檢視個人意志力、自信底氣與行動推進力',
    options: [
      { label: '清楚知道自己要什麼，能果斷行動並對選擇負責', score: 1 },
      { label: '大致有方向，但遇到重要抉擇會反覆權衡', score: 2 },
      { label: '容易自我懷疑或害怕做錯決定，胃部偶爾有緊縮感', score: 3 },
      { label: '行動力低落、容易退縮或過度迎合他人，感到無力感', score: 4 },
    ],
  },
  {
    id: 'q4-heart',
    chakra: 'heart',
    chakraLabel: '心輪',
    question: '談到過去的委屈、人際摩擦或「好好愛自己」，你的心口感受最接近哪一項？',
    subtitle: '傾聽愛與接納、情緒釋放與內在溫柔的空間',
    options: [
      { label: '心境柔和開闊，能給予他人溫暖也懂得照顧自己', score: 1 },
      { label: '整體還算平靜，但想起某些往事仍有一絲酸楚', score: 2 },
      { label: '習慣把苦往心裡吞，對人際互動常保有一層保護殼', score: 3 },
      { label: '胸口常有悶感或孤立感，難以真正放下或敞開心房', score: 4 },
    ],
  },
  {
    id: 'q5-throat',
    chakra: 'throat',
    chakraLabel: '喉輪',
    question: '在重要時刻需要表達真實想法、拒絕不合理要求或溝通協調時，你通常會？',
    subtitle: '關注真實表達、清晰溝通與內外一致的誠實度',
    options: [
      { label: '能溫和而清楚地說出想法，言行一致不委屈自己', score: 1 },
      { label: '大多數時候能表達，但遇到權威或衝突會放慢語速', score: 2 },
      { label: '話到嘴邊又吞回去，事後常懊惱「當時應該說清楚」', score: 3 },
      { label: '喉嚨常有緊卡感，長期壓抑真實感受，溝通容易詞不達意', score: 4 },
    ],
  },
  {
    id: 'q6-third_eye',
    chakra: 'third_eye',
    chakraLabel: '眉心輪',
    question: '面對紛雜的資訊與人生方向選擇時，你的直覺與思緒清晰度如何？',
    subtitle: '探索直覺洞察、內在畫面與專注清明的能力',
    options: [
      { label: '直覺敏銳且思緒清晰，能在混亂中看見核心重點', score: 1 },
      { label: '偶爾靈光一現，但忙亂時容易分心', score: 2 },
      { label: '腦中念頭很多、容易過度思考，難以靜下心聽見直覺', score: 3 },
      { label: '感到迷惘、方向感模糊，或容易用眼過度、思緒打結', score: 4 },
    ],
  },
  {
    id: 'q7-crown',
    chakra: 'crown',
    chakraLabel: '頂輪',
    question: '在忙碌生活之外，你是否容易感受到與更高秩序、宇宙節奏或內在寧靜的連結？',
    subtitle: '感受靈性連結、放下執念與整體生命的安定感',
    options: [
      { label: '即使忙碌也能保有內在寧靜，相信生命自有安排', score: 1 },
      { label: '在靜心或大自然中能感受到平靜，但回到日常很快消退', score: 2 },
      { label: '常覺得與內在頻率脫節，對日常事物容易感到厭倦或疏離', score: 3 },
      { label: '感到深層孤單或與世界格格不入，渴望更高層次的指引與安定', score: 4 },
    ],
  },
];

// 上一版的生活情境題；每位訪客會在新版與上一版之間隨機取得一題，仍維持七脈輪各一題。
export const CHAKRA_LEGACY_PROMPTS: Partial<Record<ChakraKey, string>> = {
  root: '最近的生活讓你感到安穩、有根、有足夠的體力嗎？',
  sacral: '你能自然感受情緒、享受生活，也保有舒服的親密界線嗎？',
  solar: '面對選擇與責任時，你相信自己能做出決定並採取行動嗎？',
  heart: '你能接納自己的感受，也能在關係中給予與接受支持嗎？',
  throat: '你能清楚說出真實想法、需求與界線，而不過度壓抑自己嗎？',
  third_eye: '你的思緒是否清晰，能在雜訊中辨認直覺與真正重要的方向？',
  crown: '你能留出安靜空間，感受更大的視野並放下無法控制的事嗎？',
};

export const CHAKRA_PROFILES: Record<ChakraKey, ChakraProfile> = {
  root: {
    key: 'root',
    name: '海底輪',
    sanskrit: 'Muladhara',
    colorHex: '#B91C1C',
    accentBg: 'rgba(185, 28, 28, 0.12)',
    element: '大地（Earth）',
    theme: '安全感、生存根基、穩定與實踐',
    imbalanceSign: '近期容易感到不安、缺乏踏實感、體力透支或對金錢與變動緊繃。',
    guidance: '先穩住腳下的土，才能安心走向遠方。讓生活作息與物質節奏回到可掌握的步調。',
    recipe: {
      recipeName: '【紮根安穩・大地歸位】客製手鍊配方',
      mainStone: {
        name: '黑碧璽 / 紅石榴石',
        role: '核心定錨主石',
        reason: '協助吸附雜亂外在磁場、穩固氣場根基，提升安全感與生命活力。',
      },
      supportStone: {
        name: '茶晶 / 紅玉髓',
        role: '溫和轉化輔石',
        reason: '緩解焦慮與緊繃情緒，將浮躁的能量沉澱為踏實的行動力。',
      },
      bridgeStone: {
        name: '白水晶 ＋ 925純銀或14K包金隔珠',
        role: '能量淨化與平衡橋樑',
      },
      wearingTip: '建議日常配戴於左手（接收穩定與安心能量），重要決策或奔波日可加強覺察。',
      cleansingTip: '可使用白鼠尾草煙燻、音叉/頌缽或白水晶碎石靜置淨化（避免長時間曝曬）。',
    },
  },
  sacral: {
    key: 'sacral',
    name: '臍輪',
    sanskrit: 'Svadhishthana',
    colorHex: '#EA580C',
    accentBg: 'rgba(234, 88, 12, 0.12)',
    element: '水（Water）',
    theme: '情感流動、創造力、親密界線與愉悅感',
    imbalanceSign: '近期情感容易起伏或壓抑，創造靈感受阻，或在人際界線上感到勉強。',
    guidance: '允許感受像水一樣流動而不氾濫，重新找回讓自己感到愉悅與滋養的節奏。',
    recipe: {
      recipeName: '【流轉滋養・溫柔豐盛】客製手鍊配方',
      mainStone: {
        name: '橘月光石 / 太陽石',
        role: '核心喚醒主石',
        reason: '溫柔喚醒情感流動與創造靈感，帶來溫暖陽光般的喜悅與吸引力。',
      },
      supportStone: {
        name: '紅紋瑪瑙 / 粉晶',
        role: '情緒安撫輔石',
        reason: '柔化緊繃的情緒與防衛心，協助在關係中建立健康而溫柔的界線。',
      },
      bridgeStone: {
        name: '白水晶 ＋ 14K包金隔珠',
        role: '能量調和與光澤點綴',
      },
      wearingTip: '適合在創作、聚會或需要展現親和力時配戴，感受情緒慢慢鬆開。',
      cleansingTip: '建議使用月光照射、白水晶碎石或聲音淨化，保持溫潤能量。',
    },
  },
  solar: {
    key: 'solar',
    name: '太陽神經叢',
    sanskrit: 'Manipura',
    colorHex: '#D97706',
    accentBg: 'rgba(217, 119, 6, 0.12)',
    element: '火（Fire）',
    theme: '自信底氣、行動力、自我價值與決策',
    imbalanceSign: '近期容易猶豫不決、自我懷疑、意志力疲乏，或在人群中過度壓抑自己。',
    guidance: '點亮內在的暖陽而非灼燒自己，把焦慮轉化為清晰、有節奏的一步行動。',
    recipe: {
      recipeName: '【暖陽自信・果斷破局】客製手鍊配方',
      mainStone: {
        name: '黃水晶 / 鈦晶（或金髮晶）',
        role: '核心聚能主石',
        reason: '強化個人意志力、自信與清晰決策力，支援目標推進與豐盛顯化。',
      },
      supportStone: {
        name: '綠幽靈 / 虎眼石',
        role: '穩健推進輔石',
        reason: '兼具洞察與務實推進力，幫助在關鍵時刻站穩立場、不輕易動搖。',
      },
      bridgeStone: {
        name: '白水晶 ＋ 14K包金隔珠',
        role: '能量放大與頻率校準',
      },
      wearingTip: '適合在提案、談判、開啟新計畫或需要展現自信氣場時配戴。',
      cleansingTip: '可用白水晶碎石、頌缽或溫和晨光短暫淨化，避免高溫直曬。',
    },
  },
  heart: {
    key: 'heart',
    name: '心輪',
    sanskrit: 'Anahata',
    colorHex: '#059669',
    accentBg: 'rgba(5, 150, 105, 0.12)',
    element: '風（Air）',
    theme: '愛與接納、寬恕釋放、人際和諧與療癒',
    imbalanceSign: '心口常感到悶、緊或孤單，習慣把委屈往肚裡吞，對愛與被愛有些保留。',
    guidance: '先對自己溫柔，心門才能自然打開。釋放沉重的防備，讓愛雙向流動。',
    recipe: {
      recipeName: '【心光綻放・溫柔療癒】客製手鍊配方',
      mainStone: {
        name: '摩根石 / 粉晶（或草莓晶）',
        role: '核心療癒主石',
        reason: '安撫心輪緊繃與情緒創傷，滋養自我接納、溫柔包容與人際緣分。',
      },
      supportStone: {
        name: '綠東菱玉 / 捷克隕石（或紫鋰輝）',
        role: '平衡舒緩輔石',
        reason: '舒緩心緒壓力，帶來清新而安定的療癒能量，幫助放下執念。',
      },
      bridgeStone: {
        name: '白水晶 ＋ 玫瑰金/925純銀隔珠',
        role: '純淨放大與柔和過渡',
      },
      wearingTip: '日常皆可配戴，睡前可將手鍊置於胸口或枕邊靜心深呼吸。',
      cleansingTip: '建議以白水晶碎石、音頻或月光淨化，維持溫和純淨的療癒頻率。',
    },
  },
  throat: {
    key: 'throat',
    name: '喉輪',
    sanskrit: 'Vishuddha',
    colorHex: '#0284C7',
    accentBg: 'rgba(2, 132, 199, 0.12)',
    element: '乙太／聲音（Ether / Sound）',
    theme: '真實表達、清晰溝通、傾聽與界線',
    imbalanceSign: '常覺得有話說不出口、溝通容易誤解，或為了維持表面和諧而壓抑真實需求。',
    guidance: '你的聲音值得被聽見。用溫和而堅定的語句，說出內心真正想傳達的話。',
    recipe: {
      recipeName: '【澄澈發聲・自在溝通】客製手鍊配方',
      mainStone: {
        name: '海藍寶 / 藍紋瑪瑙',
        role: '核心暢通主石',
        reason: '舒緩喉輪緊繃與表達阻礙，提升溝通清晰度、冷靜度與真誠感染力。',
      },
      supportStone: {
        name: '藍磷灰石 / 拓帕石',
        role: '清晰聚焦輔石',
        reason: '幫助梳理思緒邏輯，讓表達更有條理且不失溫度。',
      },
      bridgeStone: {
        name: '白水晶 ＋ 925純銀隔珠',
        role: '頻率淨化與清晰傳導',
      },
      wearingTip: '適合在簡報、會議、重要對話或需要釐清人際誤解時配戴。',
      cleansingTip: '可使用頌缽/音叉聲波、白水晶碎石或煙燻淨化（海藍寶請避免長時間曝曬）。',
    },
  },
  third_eye: {
    key: 'third_eye',
    name: '眉心輪',
    sanskrit: 'Ajna',
    colorHex: '#4F46E5',
    accentBg: 'rgba(79, 70, 229, 0.12)',
    element: '光（Light）',
    theme: '直覺洞察、清晰專注、內在智慧與方向感',
    imbalanceSign: '思緒容易打轉或過度分析、缺乏方向感，或常感到用腦過度、難以靜心。',
    guidance: '暫停過度推演，讓內在的直覺與沉靜浮現，看清真正重要的方向。',
    recipe: {
      recipeName: '【靈光澄明・直覺指引】客製手鍊配方',
      mainStone: {
        name: '拉長石（光譜石）/ 堇青石',
        role: '核心洞察主石',
        reason: '喚醒直覺感知與內在洞察力，過濾干擾訊息，幫助看清事物全貌。',
      },
      supportStone: {
        name: '紫水晶 / 青金石',
        role: '靜心定神輔石',
        reason: '平撫紛亂思緒與過度焦慮，提升專注力與智慧判斷。',
      },
      bridgeStone: {
        name: '白水晶 ＋ 925純銀隔珠',
        role: '光感放大與思緒澄澈',
      },
      wearingTip: '適合在規劃方向、研習創作或冥想靜心前配戴，感受眉心逐漸放鬆。',
      cleansingTip: '建議使用月光、白水晶碎石或聲音淨化，細膩呵護光澤與能量。',
    },
  },
  crown: {
    key: 'crown',
    name: '頂輪',
    sanskrit: 'Sahasrara',
    colorHex: '#7E22CE',
    accentBg: 'rgba(126, 34, 206, 0.12)',
    element: '純粹意識（Pure Consciousness）',
    theme: '內在寧靜、靈性連結、放下執念與宏觀視野',
    imbalanceSign: '容易感到孤單疏離、對日常失去熱情，或渴望更高的平靜與生命意義。',
    guidance: '不需要急著掌控一切，在靜默與臣服中，重新與內在深處的平靜接軌。',
    recipe: {
      recipeName: '【靜心歸一・高頻寧靜】客製手鍊配方',
      mainStone: {
        name: '超七水晶 / 紫龍晶（或透石膏/白水晶高品級）',
        role: '核心連結主石',
        reason: '協助連結高頻平靜與內在智慧，轉化低頻疲憊，提升整體能量場的和諧。',
      },
      supportStone: {
        name: '紫水晶 / 丹泉石',
        role: '安神轉念輔石',
        reason: '釋放對結果的緊抓與執念，帶來深層的寧靜與清明感。',
      },
      bridgeStone: {
        name: '白水晶 ＋ 925純銀或14K包金隔珠',
        role: '能量串聯與純淨共鳴',
      },
      wearingTip: '適合在靜心冥想、靈性學習或需要沉澱心境的時刻配戴。',
      cleansingTip: '建議以聲音、月光或白水晶簇溫和淨化。',
    },
  },
};

export const CHAKRA_DETAILED_DESCRIPTIONS: Record<ChakraKey, string> = {
  root: '海底輪關乎你對生活的基本信任、身體落地感與資源安全。當它需要平衡時，常見表現是作息失序、對金錢或未來反覆擔心，身體也容易緊繃疲憊。你不是不夠努力，而是能量一直用在防備。現在適合先整理睡眠、飲食與固定支出，讓身體重新感到可預期，再把目標拆成小步驟，安全感會從可完成的日常行動中慢慢長回來。',
  sacral: '臍輪象徵情緒流動、創造力與享受生命的能力。失衡時，你可能習慣壓下感受、在人際中過度配合，或明明想創作卻覺得靈感乾涸；親密與界線也容易拉扯。這不是要你立刻變得外向，而是重新允許自己感受喜歡與不喜歡。從安排一段不為成果服務的興趣時間、誠實說出一個需要開始，讓情緒有出口，愉悅與界線就能恢復彈性。',
  solar: '太陽神經叢是自我價值、決策與把意念化成行動的中心。卡住時，你會在重要選擇前反覆比較、害怕犯錯，或為了證明自己而過度承擔，最後身心都被消耗。此刻的調整不是逼自己更強，而是辨認哪些責任真正屬於你。每天完成一個可控的小決定，練習用清楚的期限與界線回應他人，當你累積「我做得到」的經驗，主導感會回到身上。',
  heart: '心輪承接愛、接納與情緒釋放，也影響你能否在關係中給予與接受支持。失衡時，可能表面溫和，內在卻把委屈收得很深；或對過去的人事仍有牽掛，難以真正信任。這不是要你忽略傷口，而是把自我照顧放回關係裡。先承認自己的感受，再選擇一個安全的人分享，不必一次原諒所有人。當付出與接受逐漸平衡，心會重新有空間呼吸。',
  throat: '喉輪關乎真實表達、溝通與界線，讓內在感受能被世界聽見。需要平衡時，你可能話到嘴邊又吞回去，事後反覆懊惱，或為了避免衝突而答應太多，最後以冷淡或疲憊收場。調整方向是把誠實變得溫柔而具體：先說事實，再說感受與需求，最後提出可行選項。從小事練習拒絕與確認，聲音會逐漸找回穩定，不必靠提高音量證明自己。',
  third_eye: '眉心輪代表洞察、專注與在雜訊中辨識方向的能力。失衡時，資訊越收集越焦慮，腦中同時跑著許多可能性，直覺與恐懼也容易混在一起。你需要的不是更多答案，而是讓思緒有沉澱的空間。每天安排短暫無螢幕時間，把選項寫下並分辨「已知、未知、下一步」，再觀察身體對決定的反應。當注意力回到當下，清晰會自然取代過度推演。',
  crown: '頂輪連結內在平靜、宏觀視野與對生命意義的感受。需要平衡時，你可能對日常失去興趣，急著尋找更高答案，或因無法控制的事而陷入疏離與執著。真正的連結不在逃離生活，而在安靜地回到此刻。可以透過散步、呼吸、祈禱或自然觀察，讓靈性體驗落實在身體與行動；保留懷疑與界線，宏觀視野才會成為穩定而非飄浮。',
};
