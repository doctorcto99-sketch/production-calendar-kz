"""Render the APK's actual assets in Chromium with a simulated Android theme bridge."""
import sys,os,zipfile,math,re
from pathlib import Path
from playwright.sync_api import sync_playwright
apk=zipfile.ZipFile(sys.argv[1])
out=Path(sys.argv[2]) if len(sys.argv)>2 else None
if out:out.mkdir(exist_ok=True,parents=True)
def handler(route):
 name=route.request.url.split('/')[-1]
 try:data=apk.read('assets/'+name)
 except KeyError:return route.abort()
 route.fulfill(body=data,content_type={'mjs':'text/javascript','js':'text/javascript','html':'text/html','css':'text/css'}[name.split('.')[-1]])
def lum(css):
 rgb=[int(n)/255 for n in re.findall(r'\d+',css)[:3]]
 return sum((v/12.92 if v<=0.04045 else ((v+.055)/1.055)**2.4)*w for v,w in zip(rgb,[.2126,.7152,.0722]))
def contrast(f,b):
 x,y=sorted([lum(f),lum(b)])
 return (y+.05)/(x+.05)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get("CHROME"),args=['--disable-gpu'])
 for w in [360,430]:
  for dark in [True,False]:
   mode='dark' if dark else 'light'
   inverse='light' if dark else 'dark'
   p=browser.new_page(viewport={'width':w,'height':890},color_scheme=inverse,device_scale_factor=2,locale='ru-RU')
   p.set_default_timeout(4000)
   errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.route('**/*',handler)
   p.clock.set_fixed_time('2027-01-03T06:00:00Z')
   p.add_init_script('''window.night='''+str(dark).lower()+''';
    window.NativeCalendar={isNight:()=>window.night,syncMode:(s,persist)=>{window.mode=s;if(persist)window.savedMode=s}};
    new MutationObserver(()=>{if(document.documentElement?.dataset.theme&&!window.initial)window.initial=document.documentElement.dataset.theme}).observe(document,{subtree:true,attributes:true,attributeFilter:['data-theme']});''')
   def shot(name):
    if out and w==430:
     p.wait_for_timeout(160)
     p.screenshot(path=str(out/(name+'-'+mode+'.png')))
   def check(m,first=False):
    p.wait_for_selector('#grid button')
    assert p.locator('html').get_attribute('data-theme')==m
    if first:assert p.evaluate('window.initial')==m
    assert p.evaluate("document.body.scrollWidth===innerWidth")
   def choose(m):
    p.click('#openSettings');p.get_by_text('Внешний вид',exact=True).click()
    p.select_option('#themeMode',m);p.click('#doneSettings')
    assert p.evaluate('window.mode')==p.evaluate('window.savedMode')==m
   def system(night,event='androidtheme'):
    p.evaluate('''([dark,event])=>{window.night=dark;(event==='visibilitychange'?document:window).dispatchEvent(new Event(event))}''',[night,event])
   p.goto('https://appassets.androidplatform.net/index.html')
   check(mode,True)
   assert p.inner_text('h1')=='Производственный календарь'
   assert '1.2.1' not in p.inner_text('body') and 'V8' not in p.inner_text('body')
   shot('01-month')
   colors=p.evaluate("""()=>Array.from(document.querySelectorAll('#grid .day'),el=>[getComputedStyle(el).color,getComputedStyle(el).backgroundColor])""")
   legend=p.evaluate("""()=>Array.from(document.querySelectorAll('#legend span'),el=>[getComputedStyle(el).color,getComputedStyle(document.querySelector('.calendar')).backgroundColor])""")
   score=min(contrast(*pair) for pair in colors+legend)
   assert score>=4.5,score
   p.click('#openSettings');p.click('#about>summary')
   assert '1.2.1' in p.inner_text('#about')
   p.locator('#about').evaluate("e=>e.scrollIntoView({block:'center'})");shot('02-about');p.click('#cancelSettings')
   assert p.evaluate("window.savedMode")=="system"
   p.click('#openSettings');p.get_by_text('Внешний вид',exact=True).click()
   p.select_option('#themeMode',inverse)
   check(inverse)
   assert p.evaluate("window.savedMode")=="system"
   p.click("#cancelSettings");check(mode)
   system(not dark);check(inverse)
   system(dark,'visibilitychange');check(mode)
   for m in ('light','dark'):
    choose(m);check(m);system(m!='dark');check(m)
    p.reload();check(m,True)
   choose('system');check(mode)
   p.reload();check(mode,True)
   p.click('#chooseSchedule');p.click('#shiftBtn')
   p.fill('#anchor','2027-01-01')
   p.click('[data-cycle="28"]')
   assert p.input_value('#on')==p.input_value('#off')=='28'
   p.locator('[data-cycle="28"]').evaluate("e=>e.scrollIntoView({block:'center'})")
   shot('03-cycle')
   p.click('#applyShift')
   p.locator('#payGroup>summary').click();p.fill('#payRate','1500')
   p.click('#premGroup>summary');p.locator('.premiumConfig:has(#premiumState)>summary').click()
   p.check('#holidayPremium')
   p.locator('#holidayPremium').evaluate("e=>e.scrollIntoView({block:'center'})")
   shot('04-premium')
   p.click('#taxGroup>summary');p.check('#standard');p.check('#relief')
   p.locator('#standard').evaluate("e=>e.closest('details').scrollIntoView({block:'start'})")
   shot('05-tax')
   p.get_by_text('История работы',exact=True).click();p.check('#confirmHistory');p.click('#doneSettings')
   assert not p.is_visible('dialog'),p.inner_text('#historyError')
   assert '28/28' in p.inner_text('#activeSchedule')
   assert '26 фев' in p.inner_text('#nextWork'),p.inner_text('#nextWork')
   p.evaluate('scrollTo(0,0)');shot('06-shift')
   p.locator('#grid button').nth(2).click()
   p.click('#editBlock summary');p.locator('.factQuick button').nth(1).click()
   p.click('#saveDay')
   assert '8 ч' in p.inner_text('#hoursRow')
   p.locator('#hoursRow').evaluate("e=>e.scrollIntoView({block:'center'})")
   shot('07-actual')
   p.click('#payOutput summary')
   p.locator('.monthPay').evaluate("e=>e.scrollIntoView({block:'start'})")
   shot('08-pay')
   p.click('#nextWork');assert p.input_value('#monthJump')=='1'
   p.click('#resetMonth');assert p.input_value('#monthJump')=='0'
   p.click('#chooseSchedule');p.fill('#on','13');p.fill('#off','6')
   p.get_by_text('История работы',exact=True).click();p.check('#confirmHistory');p.click('#doneSettings')
   p.reload();assert '13/6' in p.inner_text('#activeSchedule')
   p.click('#chooseSchedule');p.click('#sixBtn')
   p.get_by_text('История работы',exact=True).click();p.check('#confirmHistory');p.click('#doneSettings')
   assert '6/1' in p.inner_text('#activeSchedule')
   assert not errors,errors
   print(w,mode,'PASS Android mock vs opposite CSS, initial DOM, overrides, reload, event/resume, phase, custom, six, hours. min contrast',round(score,2),flush=True)
   p.close()
