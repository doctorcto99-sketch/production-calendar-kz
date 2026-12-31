"""Static resolution of this project's style variants. Does not start Android."""
from pathlib import Path
import xml.etree.ElementTree as ET
import sys,zipfile,re,subprocess,os
base=Path(__file__).resolve().parents[1]
package='com.timontools.productioncalendar.kz'
android='{http://schemas.android.com/apk/res/android}'
app=ET.parse(base/'AndroidManifest.xml').find('application')
assert app.get(android+'theme')=='@style/AppTheme'
assert 'uiMode' in app.find('activity').get(android+'configChanges').split('|')
for version in range(26,36):
 for dark in [False,True]:
  styles={}
  colors={}
  for suffix in ['']+(['-night'] if dark else [])+[f'-v{v}' for v in range(26,version+1)]:
   for f in (base/'res'/('values'+suffix)).glob('*.xml'):
    for item in ET.parse(f).getroot():
     if item.tag=='style':styles[item.get('name')]=item
     if item.tag=='color':colors['@color/'+item.get('name')]=item.text
  st='AppTheme'
  layers=[]
  while st in styles:
   layers.append(styles[st]);st=layers[-1].get('parent')
   assert len(layers)<10
  assert st=='android:style/Theme.Material.'+('' if dark else 'Light.')+'NoActionBar'
  attrs={i.get('name'):i.text for layer in reversed(layers) for i in layer}
  assert colors[attrs['android:windowBackground']]==('#101C22' if dark else '#EFF5F4')
  assert attrs['android:windowLightStatusBar']==str(not dark).lower()
  if version>=27:assert attrs['android:windowLightNavigationBar']==str(not dark).lower()
  if version>=29:
   assert attrs['android:isLightTheme']==str(not dark).lower()
   assert attrs['android:forceDarkAllowed']=='false'
  if version>=31:assert colors[attrs['android:windowSplashScreenBackground']]==colors[attrs['android:windowBackground']]
print('20 static day/night resource combinations API 26–35 PASS')
src=(base/'src'/package.replace('.','/')/'MainActivity.java').read_text()
onCreate=src[src.index('public void onCreate('):]
steps=['night=readNight()', 'selection=getSharedPreferences','setTheme(hostStyle())','super.onCreate(state)','new WebView(this)','paintChrome();','addJavascriptInterface','web.loadUrl(HOME)']
assert [onCreate.index(s) for s in steps]==sorted(onCreate.index(s) for s in steps)
assert 'public boolean isNight(){return night;}' in src and 'volatile boolean night' in src
assert 'getTheme().applyStyle(hostStyle(),true)' in src and 'if(persist)' in src
assert 'onConfigurationChanged(' in src and 'onResume()' in src
with zipfile.ZipFile(sys.argv[1]) as z:
 for f in (base/'assets').iterdir():assert f.read_bytes()==z.read('assets/'+f.name)
 h=z.read('assets/index.html').decode()
 assert '<script src="theme.js"></script>' in h
 assert h.index('src="theme.js"')<h.index('rel="stylesheet"')<h.index('src="app.mjs"')
 assert b'bridge.isNight()' in z.read('assets/theme.js')
 assert ('L'+package.replace('.','/')+'/MainActivity;').encode() in z.read('classes.dex')
print('Host initialization order, bridge, CSS order, DEX and assets PASS')
sdk=Path(os.environ['ANDROID_HOME'])
aapt=sdk/'build-tools/35.0.0/aapt2'
resources=subprocess.check_output([str(aapt),'dump','resources',sys.argv[1]],text=True)
assert 'Package name='+package+' ' in resources
for name,parent,light in [('Day','0x01030241','true'),('Night','0x0103022e','false')]:
 assert 'parent=style/'+name+'Host' in resources
 assert 'parent='+parent in resources.split('style/'+name+'Base\n')[1].split('resource 0x')[0]
 assert '0x01010590='+light in resources.split('style/'+name+'Host\n')[1].split('resource 0x')[0]
assert '0x0101062c=@color/launchCanvas' in resources
print('Compiled style parents, explicit lightness and splash attribute PASS')
