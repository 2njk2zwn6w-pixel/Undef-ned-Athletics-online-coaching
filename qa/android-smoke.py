"""Smoke test on disposable staging Android emulator, no login or member data."""
import re, subprocess, time, xml.etree.ElementTree as ET
from pathlib import Path
PKG="com.undefinedathletics.coaching.staging"
out=Path("smoke-output");out.mkdir(exist_ok=True)
def adb(*args, timeout=45):
    return subprocess.check_output(["adb",*args],timeout=timeout).decode("utf8","replace")
def snapshot(name):
    with (out/(name+".png")).open("wb") as f:
        subprocess.run(["adb","exec-out","screencap","-p"],stdout=f,check=True,timeout=30)
def dump():
    adb("shell","uiautomator","dump","/sdcard/ua-smoke.xml")
    return ET.fromstring(adb("shell","cat","/sdcard/ua-smoke.xml"))
def find(label,timeout=35,exact=True):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        try:
            tree=dump()
            for n in tree.iter("node"):
                vals=[n.get("text",""),n.get("content-desc","")]
                if any((v==label if exact else label in v) for v in vals):
                    b=list(map(int,re.findall(r"-?\d+",n.get("bounds",""))))
                    if len(b)==4 and b[2]>b[0] and b[3]>b[1]:return n
        except (ET.ParseError,subprocess.SubprocessError):pass
        time.sleep(1)
    raise RuntimeError("Missing UI element: "+label)
def tap(label,exact=True):
    node=find(label,exact=exact)
    b=list(map(int,re.findall(r"\d+",node.attrib["bounds"])))
    assert len(b)==4 and b[2]>b[0] and b[3]>b[1],label
    adb("shell","input","tap",str((b[0]+b[2])//2),str((b[1]+b[3])//2))
def check(label,exact=True):
    find(label,exact=exact); print("PASS",label,flush=True)
def main():
    adb("shell","am","start","-n",PKG+"/.MainActivity")
    check("Hareketler")
    snapshot("01-launch")
    tap("Hareketler");check("Hareket kütüphanesi")
    # Offline search and favorites operate with the network disabled.
    adb("shell","svc","wifi","disable");adb("shell","svc","data","disable")
    tap("Hareket veya kas grubu ara")
    adb("shell","input","text","Barbell%sSquat")
    if re.search(r"m(?:InputShown|IsInputViewShown)=true",adb("shell","dumpsys","input_method")):
        adb("shell","input","keyevent","4")
    check("Barbell Squat")
    tap("Barbell Squat favorilere ekle");check("Barbell Squat favorilerden çıkar")
    tap("Favoriler (1)",exact=False);check("Barbell Squat")
    snapshot("02-offline-favorites")
    # Restore network; a fresh launch must retain the favorite on this device.
    adb("shell","svc","wifi","enable");adb("shell","svc","data","enable")
    adb("shell","am","force-stop",PKG)
    adb("shell","am","start","-n",PKG+"/.MainActivity")
    tap("Hareketler");tap("Favoriler (1)",exact=False);check("Barbell Squat")
    tap("Dinlenme");check("Dinlenme sayacı")
    tap("120 sn");tap("Başlat");check("Sayaç çalışıyor")
    snapshot("03-timer-running")
    # The default 320x640 emulator needs a short scroll to expose reset and alerts.
    adb("shell","input","swipe","160","510","160","240","400")
    tap("Sıfırla")
    check("Bitiş bildirimi",exact=False)
    adb("shell","input","swipe","160","240","160","510","400")
    check("Set arası dinlenme");check("02:00")
    snapshot("04-timer-reset")
    assert adb("shell","pidof",PKG).strip(),"App process not running"
    print("PASS: Android staging smoke complete; no account login or data change",flush=True)
try:main()
except Exception:
    try:snapshot("failure")
    except Exception:pass
    try:(out/"failure-ui.xml").write_text(adb("shell","cat","/sdcard/ua-smoke.xml"))
    except Exception:pass
    raise
finally:
    try:
        adb("shell","svc","wifi","enable");adb("shell","svc","data","enable")
        (out/"logcat.txt").write_text(adb("logcat","-d","-t","400",timeout=30))
    except Exception:pass
