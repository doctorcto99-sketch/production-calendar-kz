from pathlib import Path
from playwright.sync_api import sync_playwright
import re,sys,json,os
root=Path(sys.argv[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get("CHROME"),args=['--disable-gpu'])
 for width in [360,430]:
  for theme in ['light','dark']:
   p=b.new_page(viewport={'width':width,'height':810},color_scheme=theme,service_workers='block',accept_downloads=True)
   errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.set_default_timeout(3200)
   def handle(r):
    f=root/r.request.url.split('/')[-1]
    if f.is_file():r.fulfill(path=f,content_type='text/javascript' if f.suffix=='.mjs' else None)
    else:r.abort()
   p.route('**/*',handle)
   p.goto('https://appassets.androidplatform.net/index.html')
   def layout(which):
    result=p.evaluate("""()=>[document.body.scrollWidth-innerWidth,document.querySelector('dialog').scrollWidth-document.querySelector('dialog').clientWidth,[...document.querySelectorAll('button,select,summary,label.switch,input:not([type=checkbox])')].filter(el=>el.offsetWidth&&(el.offsetHeight<44||el.offsetWidth<44)).map(el=>el.id||el.className)]""")
    if result!=[0,0,[]]:print(which,result,flush=True)
    assert result==[0,0,[]]
   def group(s):p.locator('#settingsDialog').get_by_text(s,exact=True).first.click()
   def money():return re.sub(r'\s+','',p.inner_text('#payOutput'))
   def save():
    group('История работы')
    p.check('#confirmHistory')
    p.click('#doneSettings')
    assert not p.is_visible('dialog'),p.inner_text('#historyError')
   def day(n):
    return p.locator('#grid button').filter(has_text=re.compile('^'+str(n)+'(?![0-9])'))
   for m,work,rest in [(6,3,5),(11,11,17)]:
    (p.is_visible('#yearSelect') or p.click('#periodToggle'));p.select_option('#monthJump',str(m))
    assert 'work' in day(work).get_attribute('class')
    assert 'transfer' in day(rest).get_attribute('class')
    assert '?' not in p.inner_text('#grid')
    layout('swaps')
   p.fill('#start','2027-01-01');p.fill('#end','2027-12-31')
   if root.name=='assets':
    p.evaluate("window.NativeCalendar={exportICS:(name,data)=>window.testICS=data}")
    p.click('#exportICS')
    ics=p.evaluate("window.testICS")
   else:
    with p.expect_download() as download:p.click('#exportICS')
    ics=download.value.path().read_text()
   dates=re.findall('DTSTART;VALUE=DATE:([0-9]+)',ics)
   assert len(dates)==247 and {'20270703','20271211'}<=set(dates) and not {'20270705','20271217'}&set(dates)
   (p.is_visible('#yearSelect') or p.click('#periodToggle'));p.select_option('#monthJump','6')
   p.click('#openSettings');group('График');p.click('#shiftBtn')
   p.fill('#anchor','2027-07-03');p.fill('#shiftHours','12');p.click('#applyShift')
   p.click('#toPremium');group('Зарплата');p.fill('#payRate','1500')
   save()
   def gross():
    return int(re.search('Начислено([0-9]+)',money()).group(1))
   def actual(n,h):
    day(n).click();p.click('#editBlock summary')
    p.get_by_label('Фактические часы выбранной даты').fill(str(h))
    p.click('#saveDay')
   before=gross()
   actual(3,8)
   assert before-gross()==6000,(before,money())
   layout('actual')
   p.click('#openSettings');group('Надбавки');p.locator('details:has(>summary>#premiumState)>summary').click()
   p.check('#weekendPremium');p.check('#restPremium');save()
   with8=gross()
   actual(3,0)
   assert with8-gross()==18000,(with8,money())
   actual(3,8);actual(5,8)
   assert gross()==with8+18000,money()
   p.reload();(p.is_visible('#yearSelect') or p.click('#periodToggle'));p.select_option('#monthJump','6')
   assert gross()==with8+18000
   for n in [3,5]:
    day(n).click();p.click('#editBlock summary')
    assert p.get_by_label('Фактические часы выбранной даты').input_value()=='8'
    p.click('#exitDay')
   (p.is_visible('#yearSelect') or p.click('#periodToggle'));p.select_option('#monthJump','11')
   for n in [11,17]:actual(n,8)
   layout('december')
   assert not errors,errors
   print(root,width,theme,'5/2, 247 ICS entries, -6000, contract, rest, actuals PASS',flush=True)
   p.close()
