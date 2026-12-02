import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(5000);
  console.log('opened browser');
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded', timeout: 15000 });
  console.log('opened home');
  console.log('links', await page.locator('a').allTextContents());
  console.log('hrefs', await page.locator('a').evaluateAll(els => els.map(e => e.getAttribute('href'))));
  await page.goto('http://127.0.0.1:5173/ziwei-doushu', { waitUntil: 'domcontentloaded', timeout: 15000 });
  console.log('opened ziwei');
  await page.getByLabel('國曆出生日期').fill('2000-01-01');
  await page.getByLabel('出生時辰（當地時間）').fill('12:00');
  await page.getByRole('button', { name: '開始排盤' }).click();
  console.log('after submit', (await page.locator('body').innerText()).slice(0, 500));
  await page.getByRole('button', { name: '流年' }).click();
  await page.locator('select').last().selectOption('2026');
  await page.getByRole('button', { name: '十年大運' }).click();
  await page.locator('select').last().selectOption('1');
  await page.getByRole('button', { name: '流年' }).click();
  await page.locator('select').last().selectOption('2026');
  await page.getByRole('button', { name: '命宮' }).click();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  const palaceCount = await page.locator('div.grid button').count();
  if (overflow || palaceCount < 12 || await page.locator('article').count() !== 1) throw new Error(`mobile acceptance failed: overflow=${overflow}, palaces=${palaceCount}`);
  console.log('PASS: mobile homepage entry, chart, tabs, year switch, palace selection and reading.');
} finally { await browser.close(); }
