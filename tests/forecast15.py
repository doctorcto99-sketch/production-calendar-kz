from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ['CHROME'],args=['--disable-gpu'])
 for src in sys.argv[1:]:
  base=Path(src)/'assets'
  updated='1.2.1' in (base/'index.html').read_text()
  p=b.new_page(viewport={'width':360,'height':640},is_mobile=True,has_touch=True,locale='ru-RU')
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   f=base/r.request.url.split('/')[-1]
   if not f.is_file():return r.abort()
   r.fulfill(body=f.read_bytes(),content_type={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html'}[f.suffix])
  p.route('**/*',route);p.set_default_timeout(3500)
  p.clock.set_fixed_time("2027-01-03T06:00:00Z")
  p.goto('https://appassets.androidplatform.net/index.html')
  p.wait_for_selector('#grid button')
  def select(name,v):
   if not p.is_visible('#yearSelect'):p.click('#periodToggle')
   p.select_option('#'+name,str(v))
  assert p.locator('#yearSelect option').count()==110
  print(src,p.locator('#normYear option').all_text_contents())
  for y,days in [(2028,260),(2029,261),(2030,261)]:
   select('yearSelect',y);select('monthJump',1)
   assert p.locator('#grid button').count()==(29 if y==2028 else 28)
   assert 'Предварительный' in p.inner_text('#estimate')
   report=p.text_content('#annualSummary')
   print(y,p.inner_text('#hoursRow').splitlines(),report)
   assert (str(days)+' дн.' if updated else '0/12 месяцев') in report
  select('yearSelect',2027);select('monthJump',11);select('dayJump',31);select('scale',-7)
  print('cross-week',repr(p.inner_text('#estimate')))
  assert bool(p.inner_text('#estimate'))==updated
  select('scale',5);print('multi',p.inner_text('#monthLabel'),repr(p.inner_text('#estimate')))
  select('scale',1);select('monthJump',0)
  p.click('#chooseSchedule');p.click('#shiftBtn');p.click('[data-cycle="22"]')
  p.fill('#anchor','2027-01-01');p.select_option('#phase','work');p.fill('#shiftHours','12')
  p.click('#applyShift');p.get_by_text('История работы',exact=True).click();p.check('#confirmHistory');p.click('#doneSettings')
  def nextdate():return p.inner_text('#nextWork').lower().replace('\n',' ')
  print('before',nextdate());assert '14 фев' in nextdate()
  for n,status in [(7,'off'),(26,'work')]:
   p.locator('#grid button').nth(n-1).tap();p.click('#editBlock summary');p.select_option('#category',status);p.click('#saveDay')
   print('after',n,nextdate());assert ('14 фев' if updated else '8 янв') in nextdate()
  p.reload();p.wait_for_selector('#grid button');assert ('14 фев' if updated else '8 янв') in nextdate()
  select('yearSelect',2028);assert 'не подтверждены' in p.inner_text('#estimate')
  assert not errors,errors
  p.close()
