"""Fail closed on updater regressions in generated sources and, optionally, the final bundle."""
from pathlib import Path
import sys,re,zipfile,xml.etree.ElementTree as ET
v=Path(sys.argv[1])
root=Path(__file__).resolve().parent.parent
a='{http://schemas.android.com/apk/res/android}'
def require(ok,reason):
 if not ok:raise ValueError(reason)
def manifest(xml):
 m=ET.fromstring(xml)
 require(m.get('package')=='com.timontools.productioncalendar.kz' and m.get(a+'versionCode')=='17' and m.get(a+'versionName')=='1.2.2','identity')
 sdk=m.find('uses-sdk')
 require(sdk.get(a+'targetSdkVersion')=='36' and sdk.get(a+'minSdkVersion')=='26','sdk')
 require({e.get(a+'name') for e in m if e.tag.startswith('uses-permission')}=={'android.permission.'+n for n in ['INTERNET','POST_NOTIFICATIONS','RECEIVE_BOOT_COMPLETED']},'permissions')
 require(len(m.findall('.//receiver'))==1 and m.find('.//receiver').get(a+'name').endswith('.Alerts'),'receivers')
 require(m.find('application').get(a+'usesCleartextTraffic')=='false','transport')
def clean(blob):
 for token in (b'REQUEST_INSTALL_PACKAGES',b'PackageInstaller',b'InstallResult',b'Updates;',b'checkUpdate',b'publicRepo',b'api.github.com',b'releases/download',b'releases/latest',b'githubusercontent.com',b'boosty.to',b'.apk',b'DexClassLoader',b'MANAGE_UNKNOWN_APP_SOURCES'):
  require(token not in blob,token)
xml=(v/'AndroidManifest.xml').read_text()
manifest(xml)
java=list((v/'src').rglob('*.java'))
require(sorted(f.stem for f in java)==['Alerts','MainActivity','Nbk','Policy','ReminderQueue'],'native files')
assets=list((v/'assets').iterdir())
require(len(assets)==8,'assets')
blob=b'\n'.join(f.read_bytes() for f in java+assets)
clean(blob)
require(blob.count(b'openConnection(')==1 and b'https://nationalbank.kz/rss/' in blob and b'setInstanceFollowRedirects(false)' in blob,'FX')
require(b"connect-src 'none'" in blob and b'hasGesture()' in blob and b'shouldInterceptRequest' in blob,'webview')
require(b'github.com/doctorcto99-sketch/production-calendar-kz' in blob and 'Обновления через Google Play'.encode() in blob and b'id="privacy"' in blob,'UI')
for f in java+assets:
 if f.name not in ['app.mjs','index.html','MainActivity.java','Policy.java']:require(f.read_bytes()==(root/f.relative_to(v)).read_bytes(),f.name)
require('REQUEST_INSTALL_PACKAGES' in (root/'AndroidManifest.xml').read_text() and 'checkUpdate' in (root/'assets/app.mjs').read_text(),'GitHub')
for bad in [b'PackageInstaller',b'api.github.com',b'checkUpdate',b'releases/download',b'.apk',b'DexClassLoader',b'boosty.to']:
 try:clean(blob+bad)
 except ValueError:continue
 raise AssertionError(bad)
for before,after in [('INTERNET','REQUEST_INSTALL_PACKAGES'),('targetSdkVersion="36"','targetSdkVersion="35"'),('.Alerts','.InstallResult'),('versionCode="17"','versionCode="16"')]:
 try:manifest(xml.replace(before,after))
 except ValueError:continue
 raise AssertionError(after)
print('Play source PASS, 11 negative mutations rejected. GitHub updater intact.')
if len(sys.argv)>2:
 manifest(Path(sys.argv[3]).read_text())
 with zipfile.ZipFile(sys.argv[2]) as z:
  require(z.testzip()==None and 'BundleConfig.pb' in z.namelist() and 'base/manifest/AndroidManifest.xml' in z.namelist(),'bundle')
  dex=[n for n in z.namelist() if n.endswith('.dex')]
  require(dex and not any(n.upper().endswith(('.RSA','.DSA','.EC','.SF')) for n in z.namelist()),'unsigned')
  for n in dex:clean(z.read(n))
  for f in assets:require(z.read('base/assets/'+f.name)==f.read_bytes(),'asset mismatch')
 print('AAB DEX, assets, unsigned status and dumped manifest PASS')
