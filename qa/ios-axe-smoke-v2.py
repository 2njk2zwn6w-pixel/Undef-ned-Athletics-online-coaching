"""Staging-only iPhone simulator interaction test using AXe HID and accessibility."""
import json, os, re, subprocess, sys, time
from pathlib import Path

UDID, APP = sys.argv[1:3]
PKG = "com.undefinedathletics.coaching.staging"
OUT = Path("smoke-output"); OUT.mkdir(exist_ok=True)

def cmd(*args, timeout=60):
    try:
        return subprocess.check_output(args, stderr=subprocess.STDOUT, timeout=timeout).decode("utf8", "replace")
    except subprocess.CalledProcessError as exc:
        print("COMMAND FAILED:", " ".join(args[:2]), exc.output.decode("utf8","replace"), flush=True)
        raise

def axe(*args):
    return cmd("axe", *args, "--udid", UDID)

def sim(*args):
    return cmd("xcrun", "simctl", *args)

def snapshot(name):
    sim("io", UDID, "screenshot", str(OUT/(name+".png")))

def tree():
    raw = axe("describe-ui")
    (OUT/"last-tree.json").write_text(raw)
    return json.loads(raw)

def nodes(x):
    if isinstance(x,dict):
        if isinstance(x.get("frame"),dict): yield x
        for v in x.values(): yield from nodes(v)
    elif isinstance(x,list):
        for v in x: yield from nodes(v)

def find(label, exact=True, timeout=30):
    stop=time.monotonic()+timeout
    while time.monotonic()<stop:
        found=[]
        try:
            for n in nodes(tree()):
                labels=[str(n.get(k) or "") for k in ("AXLabel","AXValue","AXUniqueId","label","value","title","identifier")]
                f=n["frame"]; x,y,w,h=(float(f.get(k,0)) for k in ("x","y","width","height"))
                if n.get("hidden") or not (w>0 and h>0 and x>=0 and y>=0): continue
                if any((s==label if exact else label in s) for s in labels):found.append((w*h,x,y,w,h,labels))
            if found:return sorted(found)[0]
        except (ValueError,subprocess.SubprocessError):pass
        time.sleep(1)
    snapshot("missing-"+re.sub(r"[^a-zA-Z0-9]+","-",label)[:45])
    raise AssertionError("Missing element: "+label)

def check(label, exact=True, timeout=30):
    find(label,exact,timeout); print("PASS "+label,flush=True)

def tap(label, exact=True, timeout=30):
    _,x,y,w,h,labels=find(label,exact,timeout)
    # Prefer actual accessibility label and semantic activation; on HID errors
    # retry only an input that reported failure, using selected-screen input.
    actual=next((s for s in labels if s and (s==label if exact else label in s)),label)
    variants=[]
    if "ara" not in label.lower():
        variants.append(("tap","--label",actual,"--semantic-press"))
    variants.extend([
      ("tap","-x",str(round(x+w/2)),"-y",str(round(y+h/2))),
      ("tap","-x",str(round(x+w/2)),"-y",str(round(y+h/2)),"--input-mode","selected")
    ])
    for v in variants:
        try:
            axe(*v)
            time.sleep(.7)
            return
        except subprocess.CalledProcessError:
            continue
    raise RuntimeError("All simulator tap methods failed: "+label)

def launch():
    sim("launch",UDID,PKG)
    check("Hareketler",False,45)

def main():
    launch();snapshot("01-launch")
    tap("Hareketler",False);check("Hareket kütüphanesi");check("680 hareket")
    tap("Hareket veya kas grubu ara",False)
    try: axe("type","Barbell Squat")
    except subprocess.CalledProcessError: axe("type","Barbell Squat","--input-mode","selected")
    tap("Hareketler",False)
    check("Barbell Squat");tap("Barbell Squat favorilere ekle")
    check("Barbell Squat favorilerden çıkar");tap("Favoriler (1)",False)
    check("Barbell Squat");snapshot("02-favorites")
    sim("terminate",UDID,PKG);launch()
    tap("Hareketler",False);tap("Favoriler (1)",False);check("Barbell Squat")
    print("PASS favorite persists after relaunch",flush=True)
    tap("Dinlenme",False);check("Dinlenme sayacı")
    tap("30 sn");check("00:30");tap("Başlat")
    check("00:00",True,45);check("Dinlenme tamamlandı")
    tap("Sıfırla");check("00:30");snapshot("03-timer")
    # If the switch is below the viewport, scroll until it becomes visible.
    tap("Bitiş bildirimi",False)
    try:
        tap("Don’t Allow",False,8)
    except AssertionError:
        tap("Don't Allow",False,8)
    check("Bildirim izni verilmedi",False);snapshot("04-notification-denied")
    tap("Hesap",False);check("Hesabım");check("Gizlilik ve veriler");check("Hesap silme talebi")
    snapshot("05-account")
    print("PASS iOS staging native interactions; no account login",flush=True)

try:
    main()
except Exception:
    try:snapshot("failure")
    except Exception:pass
    raise
