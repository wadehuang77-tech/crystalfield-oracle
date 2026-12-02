import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateZiwei, annualChart, EARTHLY_BRANCHES, flowMonths } from './ziwei';
import { FLOW_MONTH_RULES_VERSION, NATAL_CASES, ZIWEI_RULES_VERSION } from './ziwei-spec';

test('versioned natal acceptance cases are defined', () => {
  assert.equal(ZIWEI_RULES_VERSION, 'north-school-v1');
  assert.deepEqual(NATAL_CASES.map(c => c.id), ['N01', 'N02', 'N03']);
  const childHour = calculateZiwei({ calendar: 'solar', date: '2000-01-01', time: '23:30', timezone: 'Asia/Taipei', gender: 'male' });
  assert.equal(childHour.palaces.length, 12);
  assert.equal(childHour.palaces.every(p => Array.isArray(p.stars)), true);
});

test('reference charts: life/body/bureau/stars/limits', () => {
  const male = calculateZiwei({ calendar: 'solar', date: '2000-01-01', time: '12:00', timezone: 'Asia/Taipei', gender: 'male' });
  assert.deepEqual({ life: ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'][male.lifePalace], body: ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'][male.bodyPalace], bureau: male.bureau, limits: male.limits.slice(0, 3).map(l => l.label) }, { life: '午', body: '午', bureau: 5, limits: ['5–14 歲', '15–24 歲', '25–34 歲'] });
  assert.deepEqual(male.palaces.slice(0, 9).map(p => p.stars), [['紫微'], ['天機'], ['七殺'], ['太陽', '天梁'], ['武曲', '天相'], ['天同', '巨門'], ['貪狼'], ['太陰'], ['廉貞', '天府']]);
  const female = calculateZiwei({ calendar: 'solar', date: '1992-03-18', time: '12:00', timezone: 'Asia/Taipei', gender: 'female' });
  assert.equal(['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'][female.lifePalace], '酉'); assert.equal(['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'][female.bodyPalace], '酉'); assert.equal(female.bureau, 5); assert.equal(female.limits[0].direction, '逆行');
});

test('independent annual flow grid and boundary', () => {
  const chart = calculateZiwei({ calendar: 'solar', date: '2000-01-01', time: '12:00', timezone: 'Asia/Taipei', gender: 'male' });
  const expected = (year: number) => { const branch = EARTHLY_BRANCHES[((year - 4) % 12 + 12) % 12]; const palace = chart.palaces.findIndex(p => p.branch === branch); const age = year - 1999 + 1; return { branch, palace, limit: age < 5 ? null : chart.limits.find(l => age >= l.start && age <= l.end)?.label ?? null }; };
  assert.deepEqual(expected(2003), { branch: '未', palace: 11, limit: '5–14 歲' });
  assert.deepEqual(expected(2004), { branch: '申', palace: 10, limit: '5–14 歲' });
  assert.deepEqual(expected(2010), { branch: '寅', palace: 4, limit: '5–14 歲' });
  assert.equal(annualChart(chart, 2004).branch, expected(2004).branch);
});

test('flow month contract covers a non-overlapping Gregorian year', () => {
  const chart = calculateZiwei({ calendar: 'solar', date: '2000-01-01', time: '12:00', timezone: 'Asia/Taipei', gender: 'male' });
  const months = flowMonths(chart, 2024);
  assert.equal(months.length, 12);
  assert.equal(months[0].start, '2024-01-01'); assert.equal(months.at(-1)?.end, '2024-12-31');
  for (let i = 1; i < months.length; i++) assert.equal(months[i - 1].end < months[i].start, true);
  assert.equal(months[1].branch, '卯'); assert.equal(months[1].stem, '丁');
});

test('flow month boundary cases remain twelve chapters', () => {
  assert.equal(FLOW_MONTH_RULES_VERSION, 'gregorian-month-v1');
  const chart = calculateZiwei({ calendar: 'solar', date: '2000-01-01', time: '12:00', timezone: 'Asia/Taipei', gender: 'male' });
  for (const year of [2023, 2024, 2025]) {
    const months = flowMonths(chart, year);
    assert.equal(months[0].start, `${year}-01-01`);
    assert.equal(months.at(-1)?.end, `${year}-12-31`);
    assert.equal(new Set(months.map(m => m.month)).size, 12);
  }
});
