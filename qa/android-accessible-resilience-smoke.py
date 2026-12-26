"""Android staging cold-start recovery, account navigation and font-scale checks.
Only run on a disposable emulator containing the staging app. No auth or data writes.
"""
import json, re, time
from pathlib import Path
from importlib.util import spec_from_file_location, module_from_spec

spec=spec_from_file_location("device_smoke",Path(__file__).with_name("android-smoke.py"))
smoke=module_from_spec(spec);spec.loader.exec_module(smoke)
adb=smoke.adb;tap=smoke.tap;check=smoke.check;snapshot=smoke.snapshot;PKG=smoke.PKG
OUT=smoke.out
results=[]
def passed(name):
    results.append(name)
    print("PASS",name,flush=True)
    (OUT/"resilience-results.json").write_text(json.dumps(results,ensure_ascii=False,indent=2))
def launch():
    adb("shell","am","start","-n",PKG+"/.MainActivity")
def net(on):
    mode="enable" if on else "disable"
    adb("shell","svc","wifi",mode)
    adb("shell","svc","data",mode)
def back():
    adb("shell","input","keyevent","KEYCODE_BACK")
def main():
    # Fail closed: never manipulate a real phone or any other app.
    assert adb("shell","getprop","ro.kernel.qemu").strip()=="1"
    assert adb("shell","pm","path",PKG).strip().startswith("package:")
    original=adb("shell","settings","get","system","font_scale").strip()
    try:
        adb("shell","am","force-stop",PKG)
        net(False)
        time.sleep(4)
        launch()
        smoke.find("Bağlantı kurulamadı",timeout=80)
        check("Tekrar dene")
        snapshot("01-offline-cold-start")
        passed("offline cold launch error and retry control")
        tap("Hareketler");check("680 hareket")
        tap("Hareket veya kas grubu ara")
        adb("shell","input","text","Barbell%sSquat")
        # New native search handles the IME action. Back is a fallback only when IME is visible.
        adb("shell","input","keyevent","66")
        time.sleep(1)
        if re.search(r"m(?:InputShown|IsInputViewShown)=true",adb("shell","dumpsys","input_method")):
            back()
            time.sleep(1)
        check("Barbell Squat")
        snapshot("02-offline-search")
        passed("offline catalog remains usable after failed web load")
        tap("Aramayı temizle");check("680 hareket")
        passed("new one-touch clear search control")
        tap("Dinlenme");check("Dinlenme sayacı");check("01:30")
        passed("offline native timer opens")
        net(True)
        time.sleep(12)
        tap("Koçluk");tap("Tekrar dene")
        smoke.find("Sınırlarını aşmaya devam.",timeout=100,exact=False)
        snapshot("03-recovered-login")
        passed("online retry recovers staging login")
        tap("Hesap");check("Hesabım");check("Hesap silme talebi")
        tap("Gizlilik ve veriler")
        smoke.find("Gizlilik ve kişisel veriler",timeout=60,exact=False)
        snapshot("04-privacy")
        passed("native account opens staging privacy")
        tap("Hesap silme talebi")
        smoke.find("Test hesabınla giriş yap",timeout=60,exact=False)
        snapshot("05-account-deletion")
        passed("privacy links to account deletion without login or mutation")
        tap("Hesap");check("Hesabım");tap("Gizlilik ve veriler")
        smoke.find("Gizlilik ve kişisel veriler",timeout=60,exact=False)
        passed("same native privacy shortcut reliably reopens its target")
        tap("Hesap silme talebi");smoke.find("Test hesabınla giriş yap",timeout=60,exact=False)
        tap("Hesap");check("Hesabım")
        back()
        smoke.find("Test hesabınla giriş yap",timeout=45,exact=False)
        passed("Android hardware back returns to coach WebView from native tab")
        adb("shell","settings","put","system","font_scale","1.3")
        time.sleep(4)
        tap("Hareketler");check("Hareket kütüphanesi")
        tap("Filtreleri temizle");check("680 hareket")
        snapshot("06-large-font-catalog")
        tap("Hesap");check("Hesabım");check("Gizlilik ve veriler")
        snapshot("07-large-font-account")
        passed("130 percent system font: essential catalog and account controls accessible")
        assert adb("shell","pidof",PKG).strip(), "staging app process missing"
        assert len(results)==10
        print("PASS 10 Android resilience and navigation checks",flush=True)
    finally:
        net(True)
        if original=="null":adb("shell","settings","delete","system","font_scale")
        else:adb("shell","settings","put","system","font_scale",original)
if __name__=="__main__":
    try:main()
    except Exception:
        try:snapshot("resilience-failure")
        except Exception:pass
        raise
    finally:
        try:(OUT/"resilience-logcat.txt").write_text(adb("logcat","-d","-t","700",timeout=30))
        except Exception:pass
