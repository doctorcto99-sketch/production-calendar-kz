"""Capture the bundled interface directly from Chromium via CDP. No device UI."""
from playwright.sync_api import sync_playwright
import sys,os,base64,zipfile,subprocess,time
from pathlib import Path
apk=zipfile.ZipFile(sys.argv[1])
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
def respond(route):
 name=route.request.url.split('/')[-1]
 try:data=apk.read('assets/'+name)
 except KeyError:return route.abort()
 route.fulfill(body=data,content_type={'mjs':'text/javascript','js':'text/javascript','html':'text/html','css':'text/css'}[name.split('.')[-1]])
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ["CHROME"],args=["--disable-gpu"])
 for theme in ["dark","light"]:
  p=browser.new_page(viewport={'width':430,'height':900},device_scale_factor=2,has_touch=True,is_mobile=True,color_scheme=theme,locale="ru-RU")
  p.route('**/*',respond);p.clock.set_fixed_time('2027-01-03T06:00:00Z')
  p.goto('https://appassets.androidplatform.net/index.html')
  p.set_default_timeout(5000)
  p.wait_for_selector('#grid button')
  proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','12','-i','-','-an','-vcodec','libx264','-threads','2','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',str(out/('Calendar-KZ-2027-'+theme+'.mp4'))],stdin=subprocess.PIPE)
  session=p.context.new_cdp_session(p)
  frames=[]
  def frame(e):
   frames.append((time.monotonic(),base64.b64decode(e['data'])))
   session.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
  session.on('Page.screencastFrame',frame)
  session.send("Page.startScreencast",{"format":"jpeg","quality":92,"everyNthFrame":1})
  def pause(n=1200):p.wait_for_timeout(n)
  pause(1800)
  p.click('#chooseSchedule');p.click('#shiftBtn');p.click('[data-cycle="22"]')
  p.fill('#anchor','2027-01-01');p.select_option('#phase','work');p.fill('#shiftHours','12');p.fill('#travelBack','1')
  p.click('#applyShift');p.get_by_text('История работы',exact=True).click();p.check('#confirmHistory');p.click('#doneSettings')
  p.locator('#grid button').nth(6).tap();pause()
  p.click('#editBlock summary');p.fill('#actual','8');p.click('#noteBlock summary');p.fill('#memo','Встреча бригады')
  p.click('#reminder summary');p.fill('#when','2027-01-07T09:00');p.fill('#message','Планёрка');pause()
  p.click('#saveDay');p.evaluate('scrollTo(0,0)');pause(2000)
  assert p.locator('#grid svg.alert').count()==1
  p.click('#openSettings');p.click('#paletteGroup summary');p.locator('#paletteGroup').evaluate("e=>e.scrollIntoView({block:'start'})");pause()
  for i in [1,4,7]:
   p.select_option('#paletteSelect',index=i);pause(900)
  p.click('#savePalette');pause();p.click('#doneSettings');pause(1600)
  for n in [2,6,12,-7,-1,1]:
   if not p.is_visible('#scale'):p.click('#periodToggle')
   p.select_option('#scale',str(n))
   if p.is_visible('#scale'):p.click('#periodToggle')
   p.evaluate('scrollTo(0,0)');pause(1700)
  session.send('Page.stopScreencast')
  end=time.monotonic();p.close()
  assert len(frames)>5
  i=0
  for step in range(int((end-frames[0][0])*12)):
   while i+1<len(frames) and frames[i+1][0]<=frames[0][0]+step/12:i+=1
   proc.stdin.write(frames[i][1])
  proc.stdin.close();assert proc.wait()==0
  print(theme,len(frames),'rendered changes',round(end-frames[0][0],1),'seconds',flush=True)
