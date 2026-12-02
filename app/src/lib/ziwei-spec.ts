/** Versioned rules used by the current Zi Wei calculator. */
export const ZIWEI_RULES_VERSION = 'north-school-v1';
export const FLOW_MONTH_RULES_VERSION = 'gregorian-month-v1';
export const ZIWEI_RULES = {
  calendar: 'ECMA-402 Chinese calendar (ICU), timezone-normalized local date',
  hour: 'two-hour earthly-branch blocks; 子時 starts at 23:00 and uses the local date supplied',
  yearBoundary: 'sexagenary year changes on Gregorian January 1 in this implementation',
  age: '虚歲 = calendar year - birth Gregorian year + 1',
  palaceOrder: '命、兄弟、夫妻、子女、財帛、疾厄、遷移、交友、官祿、田宅、福德、父母',
  transforms: '生年天干四化 table in ziwei.ts',
} as const;

export const FLOW_MONTH_RULES = {
  year: 'Gregorian Jan 1 through Dec 31, Asia/Taipei input date (UTC date serialization)',
  month: '12 Gregorian calendar chapters; month branch uses 寅起正月 and advances one branch per month',
  monthStem: '甲己丙作首, 乙庚戊作首, 丙辛庚作首, 丁壬壬作首, 戊癸甲作首',
  leapMonth: 'not represented in v1; requires a lunar/solar-term source before formal sales',
  externalReferences: [
    'https://knowyourbazi.com/ziwei/caiyun',
    'https://www.fateclick.com.tw/ziwei/learn/liuyue',
    'https://www.ncc.com.tw/soft/download/600/manual/nccsoft7.pdf',
  ],
} as const;

export const NATAL_CASES = [
  { id: 'N01', input: '2000-01-01 12:00 Asia/Taipei male', purpose: 'baseline solar / 午時' },
  { id: 'N02', input: '1992-03-18 12:00 Asia/Taipei female', purpose: '逆行大限' },
  { id: 'N03', input: '2000-01-01 23:30 Asia/Taipei male', purpose: '子時 boundary' },
] as const;
