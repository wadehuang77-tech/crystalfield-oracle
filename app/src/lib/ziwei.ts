/**
 * 紫微斗數：北派／中州派常用的安星與大限展示基礎。
 * 曆法轉換使用 ECMA-402 Chinese calendar（與 ICU 同源），避免自行複製曆表。
 * 參考：香港天文台《公曆與農曆日期對照表》、中華民國中央氣象署曆象資料。
 * 本模組只產生可檢查的盤面資料；文字解讀留在 UI，並不宣稱預測事件。
 */
export const PALACES = ['命宮', '兄弟', '夫妻', '子女', '財帛', '疾厄', '遷移', '交友', '官祿', '田宅', '福德', '父母'] as const;
export const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
const FOUR_TRANSFORM: Record<string, [string, string, string, string]> = {
  甲: ['廉貞', '破軍', '武曲', '太陽'], 乙: ['天機', '天梁', '紫微', '太陰'], 丙: ['天同', '天機', '文昌', '廉貞'],
  丁: ['太陰', '天同', '天機', '巨門'], 戊: ['貪狼', '太陰', '右弼', '天機'], 己: ['武曲', '貪狼', '天梁', '文曲'],
  庚: ['太陽', '武曲', '太陰', '天同'], 辛: ['巨門', '太陽', '文曲', '文昌'], 壬: ['天梁', '紫微', '左輔', '武曲'], 癸: ['破軍', '巨門', '太陰', '貪狼'],
};
const NAYIN: Record<string, number> = { 甲子: 2, 乙丑: 2, 丙寅: 6, 丁卯: 6, 戊辰: 5, 己巳: 5, 庚午: 5, 辛未: 5, 壬申: 4, 癸酉: 4, 甲戌: 4, 乙亥: 4, 丙子: 2, 丁丑: 2, 戊寅: 6, 己卯: 6, 庚辰: 5, 辛巳: 5, 壬午: 4, 癸未: 4, 甲申: 4, 乙酉: 4, 丙戌: 2, 丁亥: 2, 戊子: 6, 己丑: 6, 庚寅: 5, 辛卯: 5, 壬辰: 4, 癸巳: 4, 甲午: 4, 乙未: 4, 丙申: 2, 丁酉: 2, 戊戌: 6, 己亥: 6, 庚子: 5, 辛丑: 5, 壬寅: 4, 癸卯: 4, 甲辰: 4, 乙巳: 4, 丙午: 2, 丁未: 2, 戊申: 6, 己酉: 6, 庚戌: 5, 辛亥: 5, 壬子: 4, 癸丑: 4, 甲寅: 4, 乙卯: 4, 丙辰: 2, 丁巳: 2, 戊午: 6, 己未: 6, 庚申: 5, 辛酉: 5, 壬戌: 4, 癸亥: 4 };
const DAY_NAMES = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];

export type ZiweiInput = { calendar: 'solar' | 'lunar'; date: string; lunarMonth?: number; lunarDay?: number; leapMonth?: boolean; time: string; timezone: string; gender: 'male' | 'female'; year?: number };
export type Palace = { index: number; name: string; branch: string; stars: string[]; transforms: Array<{ star: string; kind: string; source: '本命' | '大限' | '流年' }> };
export type ZiweiChart = { input: ZiweiInput; solarDate: string; lunar: { year: number; month: number; day: number; leap: boolean }; yearStem: string; yearBranch: string; lifePalace: number; bodyPalace: number; bureau: number; palaces: Palace[]; limits: Array<{ start: number; end: number; palace: number; direction: '順行' | '逆行'; label: string }>; currentYear: number };

const parts = (date: Date) => {
  const values = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-chinese', { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date).filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
  const monthValue = String(values.month ?? '');
  return { relatedYear: Number(values.relatedYear), month: Number(monthValue.replace('bis', '')), day: Number(values.day), leap: monthValue.endsWith('bis') };
}
function lunarParts(date: Date) { return parts(date); }

function lunarToSolar(year: number, month: number, day: number, leap = false): string {
  const start = new Date(Date.UTC(year - 1, 0, 1, 12));
  const end = new Date(Date.UTC(year + 1, 11, 31, 12));
  for (let t = start.getTime(); t <= end.getTime(); t += 86_400_000) {
    const date = new Date(t); const value = lunarParts(date);
    if (value.relatedYear === year && value.month === month && value.day === day && value.leap === leap) return date.toISOString().slice(0, 10);
  }
  throw new Error('找不到對應的農曆日期，請確認年份、月份與日期。');
}

function solarToLunar(iso: string) { const value = lunarParts(new Date(`${iso}T12:00:00Z`)); return { year: value.relatedYear, month: value.month, day: value.day, leap: false }; }
function sexagenary(year: number) { return { stem: STEMS[((year - 4) % 10 + 10) % 10], branch: EARTHLY_BRANCHES[((year - 4) % 12 + 12) % 12] }; }
function hourBranch(time: string) { const hour = Number(time.split(':')[0]); return EARTHLY_BRANCHES[Math.floor(((hour + 1) % 24) / 2)]; }
function palaceStem(yearStem: string, branch: number) { const start = { 甲: 0, 己: 0, 乙: 4, 庚: 4, 丙: 6, 辛: 6, 丁: 8, 壬: 8, 戊: 2, 癸: 2 }[yearStem] ?? 0; return STEMS[(start + branch - 2 + 12) % 10]; }
function mainStars(ziwei: number) { const result: string[][] = Array.from({ length: 12 }, () => []); const ziweiGroup = ['紫微', '天機', '太陽', '武曲', '天同', '廉貞']; const offsets = [0, -1, -3, -4, -5, -8]; offsets.forEach((offset, i) => result[(ziwei + offset + 24) % 12].push(ziweiGroup[i])); const tianfu = (4 - ziwei + 12) % 12; const tianfuOffsets = [0, 1, 2, 3, 4, 5, 6, 10]; ['天府', '太陰', '貪狼', '巨門', '天相', '天梁', '七殺', '破軍'].forEach((star, i) => result[(tianfu + tianfuOffsets[i]) % 12].push(star)); return result; }
function normalizedStars(stars: unknown): string[] { return Array.isArray(stars) ? stars.filter((star): star is string => typeof star === 'string') : []; }

export function calculateZiwei(input: ZiweiInput): ZiweiChart {
  if (!input.time || !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) throw new Error('出生時辰未知，請補充出生時間後再排盤。');
  const lunarYear = Number(input.date.slice(0, 4));
  const normalizedLunarYear = lunarYear > 0 && lunarYear < 1911 ? lunarYear + 1911 : lunarYear;
  const solarDate = input.calendar === 'solar' ? input.date : lunarToSolar(normalizedLunarYear, input.lunarMonth ?? 1, input.lunarDay ?? 1, input.leapMonth);
  const lunar = solarToLunar(solarDate); const cyc = sexagenary(lunar.year);
  const monthBranch = (2 + lunar.month - 1) % 12; const hour = EARTHLY_BRANCHES.indexOf(hourBranch(input.time));
  const lifePalace = (monthBranch - hour + 12) % 12; const bodyPalace = (monthBranch + hour) % 12;
  const lifeStem = palaceStem(cyc.stem, lifePalace); const bureau = NAYIN[`${lifeStem}${EARTHLY_BRANCHES[lifePalace]}`] ?? 5;
  const stemIndex = STEMS.indexOf(cyc.stem);
  const remainder = ((lunar.day % bureau) + bureau) % bureau; const quotient = Math.max(1, Math.ceil(lunar.day / bureau)); const ziwei = (2 + quotient - 1 + (remainder % 2 === 0 ? remainder : -remainder) + 24) % 12;
  const stars = mainStars(ziwei);
  const palaces = PALACES.map((name, i) => ({ index: i, name, branch: EARTHLY_BRANCHES[(lifePalace - i + 12) % 12], stars: normalizedStars(stars[(lifePalace - i + 12) % 12]), transforms: [] as Palace['transforms'] }));
  const transforms = FOUR_TRANSFORM[cyc.stem]; transforms.forEach((star, i) => { const palace = palaces.find(p => p.stars.includes(star)); (palace ?? palaces[(lunar.day + i) % 12]).transforms.push({ star, kind: ['化祿', '化權', '化科', '化忌'][i], source: '本命' }); });
  const direction: '順行' | '逆行' = (stemIndex % 2 === 0) === (input.gender === 'male') ? '順行' : '逆行';
  const start = bureau; const limits = Array.from({ length: 12 }, (_, i) => ({ start: start + i * 10, end: start + i * 10 + 9, palace: (direction === '順行' ? i : -i + 12) % 12, direction, label: `${start + i * 10}–${start + i * 10 + 9} 歲` }));
  return { input, solarDate, lunar, yearStem: cyc.stem, yearBranch: cyc.branch, lifePalace, bodyPalace, bureau, palaces, limits, currentYear: input.year ?? new Date().getFullYear() };
}

export function currentAge(birth: string, year: number) { return year - Number(birth.slice(0, 4)) + 1; }
export function annualChart(chart: ZiweiChart, year: number) {
  const cyc = sexagenary(year); const flowPalace = chart.palaces.findIndex(p => p.branch === cyc.branch); const transforms = FOUR_TRANSFORM[cyc.stem];
  const palaces = chart.palaces.map(p => ({ ...p, stars: normalizedStars(p.stars), transforms: p.transforms.filter(t => t.source !== '流年') }));
  transforms.forEach((star, i) => { const palace = palaces.find(p => p.stars.includes(star)); (palace ?? palaces[(flowPalace + i) % 12]).transforms.push({ star, kind: ['化祿', '化權', '化科', '化忌'][i], source: '流年' }); });
  return { year, stem: cyc.stem, branch: cyc.branch, flowPalace, palaces, limit: chart.limits.find(limit => { const age = currentAge(chart.solarDate, year); return age >= limit.start && age <= limit.end; }) ?? null };
}
export function decadeChart(chart: ZiweiChart, period: string) {
  const limit = chart.limits.find(l => l.label === period);
  if (!limit) throw new Error('所選大限不屬於此命盤');
  const branch = chart.palaces[limit.palace].branch;
  const stem = palaceStem(chart.yearStem, EARTHLY_BRANCHES.indexOf(branch as typeof EARTHLY_BRANCHES[number]));
  const palaces = chart.palaces.map(p => ({ ...p, stars: normalizedStars(p.stars), transforms: p.transforms.filter(t => t.source !== '大限') }));
  FOUR_TRANSFORM[stem].forEach((star, i) => {
    const palace = palaces.find(p => p.stars.includes(star));
    if (palace) palace.transforms.push({ star, kind: ['化祿','化權','化科','化忌'][i], source: '大限' });
  });
  return { limit, stem, branch, flowPalace: limit.palace, palaces };
}
const MONTH_STEM_START: Record<string, number> = { 甲: 2, 己: 2, 乙: 4, 庚: 4, 丙: 6, 辛: 6, 丁: 8, 壬: 8, 戊: 0, 癸: 0 };
export type ZiweiFlowMonth = { month: number; start: string; end: string; stem: string; branch: string; palace: number; palaceName: string; stars: string[]; leap: boolean };
/** Version 1 uses the site's Gregorian year boundary and twelve solar calendar month chapters.
 * This is intentionally explicit until a lunar-month reference table is approved. */
export function flowMonths(chart: ZiweiChart, year: number): ZiweiFlowMonth[] {
  const yearCyc = sexagenary(year); const stemStart = MONTH_STEM_START[yearCyc.stem] ?? 0;
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1; const startDate = new Date(Date.UTC(year, index, 1));
    const endDate = new Date(Date.UTC(year, index + 1, 0)); const branchIndex = (2 + index) % 12;
    const palace = chart.palaces.findIndex(p => EARTHLY_BRANCHES.indexOf(p.branch as typeof EARTHLY_BRANCHES[number]) === branchIndex);
    const monthStem = STEMS[(stemStart + index) % 10]; const base = chart.palaces[palace];
    return { month, start: startDate.toISOString().slice(0, 10), end: endDate.toISOString().slice(0, 10), stem: monthStem, branch: EARTHLY_BRANCHES[branchIndex], palace, palaceName: base?.name ?? '命宮', stars: normalizedStars(base?.stars), leap: false };
  });
}
export function interpretation(_chart: ZiweiChart, palace: Palace, layer: '本命' | '大限' | '流年', topic: string) {
  const star = normalizedStars(palace.stars).join('、'); const transforms = palace.transforms.filter(t => t.source === layer).map(t => `${t.star}${t.kind}`).join('、') || '目前沒有此層四化落入本宮';
  return { focus: `${palace.name}是你在「${topic}」上可以慢慢觀察的生活面向，${star}帶來的感受可能時而明顯、時而安靜。`, triad: `本宮與對宮、兩個三合宮一起看，比單看一顆星更完整；目前本宮星曜為 ${star}。`, reminder: `${layer}四化：${transforms}。化忌代表可能較費力、值得多留意，不是固定結果。`, action: `這一週為${palace.name}寫下一個小觀察，選一個能讓你更有選擇感的行動。` };
}

export { DAY_NAMES };
