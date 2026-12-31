"""Interactions on APK assets. The bridge records calls, never physical vibration."""
from playwright.sync_api import sync_playwright
import os,sys,zipfile,datetime,calendar
from pathlib import Path
apk=zipfile.ZipFile(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=True)
levels=[-1,-7,*range(1,13)]
def handler(route):
 name=route.request.url.split('/')[-1]
 try:data=apk.read('assets/'+name)
 except KeyError:return route.abort()
 route.fulfill(body=data,content_type={'mjs':'text/javascript','js':'text/javascript','html':'text/html','css':'text/css'}[name.split('.')[-1]])
def shift(d,n):
 if n<0:return d+datetime.timedelta(days=-n)
 y,m=divmod(d.year*12+d.month-1+n,12)
 return datetime.date(y,m+1,min(d.day,calendar.monthrange(y,m+1)[1]))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get("CHROME"),args=['--disable-gpu'])
 for w,h,mode in [(360,640,'light'),(430,932,'dark'),(360,640,'dark'),(430,932,'light')]:
  p=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,color_scheme=mode,locale='ru-RU')
  p.set_default_timeout(4000);p.route('**/*',handler);errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.clock.set_fixed_time('2027-01-03T05:00:00Z')
  p.goto('https://appassets.androidplatform.net/index.html')
  def group(s):p.locator('#settingsDialog').get_by_text(s,exact=True).first.click()
  def state():return p.evaluate('JSON.parse(localStorage.getItem("calendar-kz-history-v2"))')
  def shot(name):
   p.evaluate("scrollTo(0,0)")
   p.wait_for_timeout(110)
   assert p.evaluate("document.body.scrollWidth<=innerWidth && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)"), name
   p.screenshot(path=str(out/(str(w)+'-'+mode+'-'+name+'.png')))
  def scale(n,day=None):
   if not p.is_visible('#scale'):p.click('#periodToggle')
   if day:p.select_option('#dayJump',str(day))
   p.select_option('#scale',str(n))
   if p.is_visible('#scale'):p.click('#periodToggle')
  def palette():
   p.click('#openSettings');p.click('#paletteGroup summary')
   p.locator('#paletteGroup').evaluate("e=>e.scrollIntoView({block:'start'})")
  def saved():return p.evaluate("localStorage.getItem('calendar-kz-palette-v1')")
  def scores(selector):
   return p.eval_on_selector_all(selector,"""els=>{
    const l=c=>c.match(/[0-9]+/g).slice(0,3).reduce((s,v,i)=>{v/=255;return s+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)},.05);
    const cr=(a,b)=>Math.max(l(a)/l(b),l(b)/l(a));
    return els.flatMap(e=>{
      let s=getComputedStyle(e),b=s.backgroundColor;
      return [cr(s.color,b),...[...e.querySelectorAll('.flag')].map(f=>cr(f.tagName==='svg'?getComputedStyle(f).fill:getComputedStyle(f).backgroundColor,b))]});
   }""")
  scale(-7,1)
  for row in p.locator('#diary .entry').all()[:4]:
   assert 'Нет графика' in row.inner_text() and '8 ч' not in row.inner_text(),row.inner_text()
  shot('prestart');scale(1)
  p.click('#chooseSchedule');p.click('#shiftBtn');p.click('[data-cycle="22"]')
  p.fill('#anchor','2027-01-01');p.select_option('#phase','work');p.fill('#shiftHours','12')
  p.fill('#travelBack','1');p.fill('#travelOut','1')
  p.click('#applyShift');group('История работы');p.check('#confirmHistory');p.click('#doneSettings')
  p.evaluate("""()=>{
    let key='calendar-kz-history-v2',h=JSON.parse(localStorage[key]);
    for (let [n,status] of Object.entries({7:'work',8:'training',9:'vacation',10:'sick',11:'travel',12:'off',13:'other'})) {
      h.days['2027-01-'+n.padStart(2,'0')]={status,plan:n==='8'?11:null,note:n==='7'?'Встреча бригады':'',reminder:n==='7'?{when:'2027-01-07T09:00',label:'Планёрка',zone:'device'}:null};
    }
    h.worked['2027-01-07']=8;
    localStorage[key]=JSON.stringify(h)
  }""")
  p.reload();p.wait_for_selector('#grid button')
  assert state()['start']=='2027-01'
  assert len(set(p.locator('#grid button').nth(i).evaluate("e=>getComputedStyle(e).backgroundColor") for i in range(7,11)))==4
  scale(1,7)
  results=[]
  for n in [1,-7,-1,2,3,6,12]:
   scale(n)
   selector=('#grid' if n==1 else '#diary' if n<0 else '#overview')+' [data-kind]'
   el=p.locator(selector).filter(has=p.locator('svg.alert')).first
   assert el.get_attribute('data-kind')=='work',el.get_attribute('title')
   for cls in ['holiday','note','alert','edit']:assert el.locator('.flag.'+cls).count()==1
   if n>0:
    road=p.locator(selector).nth(22)
    assert road.get_attribute('data-kind')=='travel' and road.locator('.flag.travel').count()==1
    assert road.evaluate('e=>getComputedStyle(e).backgroundColor')==p.locator(selector).nth(10).evaluate('e=>getComputedStyle(e).backgroundColor')
    results+=scores('#legend i')
   results+=scores(selector)
   shot('view'+str(n))
  p.locator('#overview button').first.tap()
  assert p.is_visible('#grid') and not p.is_visible('#daySheet')
  old=state();palette()
  opts=p.locator('#paletteSelect option').all_text_contents()
  assert len(opts)==9
  for i,name in enumerate(opts[:-1]):
   p.select_option('#paletteSelect',label=name)
   p.click('#savePalette')
   assert name in saved()
   results+=scores('#palettePreview i')+scores('#grid button')
   if i==0:shot('scheme')
  p.select_option('#paletteSelect','custom')
  for i,field in enumerate(p.locator('#paletteFields input[type=text]').all()):
   field.fill('#%06x'%((i*1375319)%16777216))
  p.fill('#hex-sick','#ffffff')
  prev=saved();p.fill('#hex-work','bad');p.click('#savePalette');assert saved()==prev
  p.fill('#hex-work','#106AD9');p.click('#savePalette')
  results+=scores('#palettePreview i')+scores('#grid button')
  assert min(results)>=4.5,min(results)
  p.locator('#paletteGroup').evaluate("e=>e.scrollIntoView({block:'start'})")
  shot('custom')
  custom=saved();p.click('#cancelSettings');p.reload();palette()
  assert p.input_value('#paletteSelect')=='custom' and p.input_value('#hex-work')=='#106AD9'
  assert state()==old
  group('Внешний вид');p.select_option('#themeMode','dark' if mode=='light' else 'light')
  p.check('#accentOwn');p.fill('#accentHex','#802090');p.click('#doneSettings')
  p.reload();p.wait_for_selector('#grid button');assert saved()==custom
  assert p.evaluate("document.documentElement.style.getPropertyValue('--accent')")!=''
  old=state();palette();p.click('#resetPalette');p.click('#savePalette');p.click('#cancelSettings')
  assert saved()!=custom and old==state()
  palette();p.select_option('#paletteSelect',index=2);p.click('#doneSettings');p.reload();p.wait_for_selector('#grid button')
  assert opts[2] in saved()
  old=state()
  p.evaluate("localStorage.setItem('calendar-kz-palette-v1','{bad')");p.reload();p.wait_for_selector('#grid button')
  assert saved()=='{bad' and old==state()
  assert not errors,errors
  print(w,mode,'PASS',len(results),'contrast samples, minimum',round(min(results),3),'8 presets + all custom fields, theme, accent, reload, reset, malformed storage, prestart, Jan7 four independent flags',flush=True)
  p.close()
