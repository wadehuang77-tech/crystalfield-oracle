import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { calculateZiwei } from '../src/lib/ziwei';
const chart = calculateZiwei({calendar:'solar',date:'2000-01-01',time:'12:00',timezone:'Asia/Taipei',gender:'male'});
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
 const page=await browser.newPage(); const previews:any[]=[];let orders=0;
 await page.route('**/api/**',async route=>{
  const path=new URL(route.request().url()).pathname;let data:any={};
  if(path==='/api/ziwei/snapshots')data=route.request().method()==='POST'?{id:'chart-a'}:{snapshots:[{id:'chart-a',created_at:'2026-12-01',chart_json:JSON.stringify(chart),input_json:JSON.stringify(chart.input)}]};
  else if(path==='/api/ziwei/reports')data={reports:[{id:'report-a',snapshot_id:'chart-a',report_type:'annual',period_key:'2030',status:'completed'}],notices:[]};
  else if(path==='/api/ziwei/reports/report-a')data={report:{id:'report-a',snapshot_id:'chart-a',report_type:'annual',period_key:'2030',status:'completed',report:{title:'2030 年度流年攻略',birth_date:chart.solarDate,sections:[{heading:'年度重點',body:'已還原指定命盤'}],chapters:[{heading:'1 月',body:'2030-01-01 至 2030-01-31'}]}}};
  else if(path==='/api/ziwei/checkout-preview'){const body=route.request().postDataJSON();previews.push(body);data={can_checkout:true,product:{name:body.product_code,currency:'TWD',amount:399},authorization_scope:'測試方案',period_key:body.period_key};}
  else if(path.includes('checkout')){orders++;}
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
 });
 await page.goto('http://127.0.0.1:5173/ziwei-doushu');
 await page.getByRole('button',{name:'查看報告',exact:true}).click();await page.getByText('2030-01-01 至 2030-01-31').waitFor();
 await page.reload();await page.getByRole('button',{name:'查看報告',exact:true}).click();await page.getByText('已還原指定命盤').waitFor();
 for(const [i,name] of ['查看本命方案','選擇 10 年期間','選擇流年年份','選擇 10 年期間與年份'].entries()){
  await page.getByRole('button',{name,exact:true}).click();const dialog=page.getByRole('dialog');
  if(i>0)assert.equal(await dialog.getByRole('button',{name:'確認方案與期間'}).isDisabled(),true);
  if(i===1||i===3){const select=dialog.getByLabel('你想看哪一段 10 年？');assert.equal(await select.locator('option').count(),13);await select.selectOption(chart.limits[4].label);}
  if(i===2||i===3)await dialog.getByLabel('你想看哪一年？').selectOption(String(new Date().getFullYear()));
  await dialog.getByRole('button',{name:'確認方案與期間'}).click();await dialog.getByRole('button',{name:'前往綠界付款'}).waitFor();
  const expected=i===0?'natal':i===1?chart.limits[4].label:i===2?String(new Date().getFullYear()):chart.limits[4].label+'|'+new Date().getFullYear();
  assert.equal(previews.at(-1).period_key,expected);assert.equal(orders,0);await dialog.getByRole('button',{name:'關閉'}).click();
 }
 await page.getByRole('button',{name:'重新輸入',exact:true}).click();await page.getByLabel('國曆出生日期').fill('2000-01-01');await page.getByLabel('出生時辰（當地時間）').fill('12:00');await page.getByRole('button',{name:'開始排盤'}).click();await page.getByRole('button',{name:'重新輸入',exact:true}).waitFor();
 console.log('PASS four purchase dialogs, required periods, chart limits, confirmation before order, full report/months, reload, restored chart, free chart');
} finally {await browser.close();}
