"""Smoke test on disposable staging Android emulator, no login or member data."""
import csv, io, re, subprocess, time, unicodedata, xml.etree.ElementTree as ET
from pathlib import Path
PKG="com.undefinedathletics.coaching.staging"
out=Path("smoke-output");out.mkdir(exist_ok=True)
def adb(*args, timeout=45):
    return subprocess.check_output(["adb",*args],timeout=timeout).decode("utf8","replace")
def snapshot(name):
    with (out/(name+".png")).open("wb") as f:
        subprocess.run(["adb","exec-out","screencap","-p"],stdout=f,check=True,timeout=30)
def dump():
    adb("shell","rm","-f","/sdcard/ua-smoke.xml")
    result=adb("shell","uiautomator","dump","/sdcard/ua-smoke.xml")
    if "dumped to:" not in result.lower():raise ET.ParseError("Fresh Android UI dump unavailable")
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
def ocr(name):
    snapshot(name)
    data=subprocess.check_output(["tesseract",str(out/(name+".png")),"stdout","-l","eng+tur","--psm","11","tsv"],stderr=subprocess.DEVNULL,timeout=20).decode("utf8","replace")
    (out/(name+"-ocr.tsv")).write_text(data)
    return list(csv.DictReader(io.StringIO(data),delimiter="\t"))
def clock_seconds(name):
    matches=[]
    for row in ocr(name):
        m=re.fullmatch(r"([0-2][0-9]):([0-5][0-9])",row["text"].strip())
        if m and int(row["height"])>=28:
            sec=60*int(m.group(1))+int(m.group(2))
            if sec<=120:matches.append(sec)
    assert len(matches)==1,("Timer OCR not unique",matches)
    return matches[0]
def tap_reset_while_running():
    adb("shell","input","swipe","160","510","160","220","450")
    time.sleep(1)
    rows=ocr("03c-reset-visible")
    matches=[]
    for row in rows:
        label=unicodedata.normalize("NFKD",row["text"].casefold().replace("ı","i"))
        label="".join(c for c in label if c.isalnum())
        if label=="sifirla":
            matches.append(row)
    assert len(matches)==1,"Reset button not uniquely visible in screenshot"
    x=matches[0]
    adb("shell","input","tap",str(int(x["left"])+int(x["width"])//2),str(int(x["top"])+int(x["height"])//2))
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
    tap("120 sn");tap("Başlat")
    # UIAutomator waits for idle and cannot reliably read a changing clock. Use fresh screenshots.
    time.sleep(2); first=clock_seconds("03a-timer-running");time.sleep(4);second=clock_seconds("03b-timer-running")
    assert 0<second<first<120,(first,second)
    print("PASS timer countdown screenshots",first,second,flush=True)
    tap_reset_while_running()
    check("Bitiş bildirimi",exact=False)
    adb("shell","input","swipe","160","240","160","510","400")
    check("Set arası dinlenme");check("02:00")
    snapshot("04-timer-reset")
    assert adb("shell","pidof",PKG).strip(),"App process not running"
    print("PASS: Android staging smoke complete; no account login or data change",flush=True)
if __name__=='__main__':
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
    
