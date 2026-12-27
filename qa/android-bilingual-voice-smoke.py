"""Disposable Android QA: real UI controls, no member sign-in or real speech."""
import re, time, subprocess
from pathlib import Path
from importlib.util import spec_from_file_location,module_from_spec
spec=spec_from_file_location("device_smoke",Path(__file__).with_name("android-smoke.py"))
smoke=module_from_spec(spec);spec.loader.exec_module(smoke)
adb=smoke.adb
PKG=smoke.PKG

def bounds(node):
    b=list(map(int,re.findall(r"\d+",node.get("bounds",""))))
    return b if len(b)==4 and b[2]>b[0] and b[3]>b[1] else None

def find_id(id,timeout=35,predicate=lambda n:True):
    end=time.monotonic()+timeout
    seen=None
    dump_errors=0
    fresh_dumps=0
    while time.monotonic()<end:
        try:
            tree=smoke.dump()
            fresh_dumps+=1
            for node in tree.iter("node"):
                if node.get("resource-id") not in (id,PKG+":id/"+id):
                    continue
                # Keep only the known synthetic native language control's state
                # in CI logs; do not print arbitrary WebView or member content.
                if id=="language-switch" or id.startswith(("recipe-","recipes-")):
                    seen={k:node.get(k,"")[:120] for k in ("text","content-desc","enabled","clickable","bounds")}
                if bounds(node) and predicate(node):
                    return node
        except (smoke.ET.ParseError,subprocess.SubprocessError):
            dump_errors+=1
        time.sleep(.5)
    detail=f" (fresh dumps={fresh_dumps}, dump failures={dump_errors}"
    if id=="language-switch" or id.startswith(("recipe-","recipes-")):
        detail+=f", last control={seen!r}"
    raise RuntimeError("Missing or not ready: "+id+detail+")")

def tap_id(id,timeout=35):
    node=find_id(id,timeout,lambda n:n.get("enabled")=="true" and n.get("clickable")=="true")
    b=bounds(node)
    adb("shell","input","tap",str((b[0]+b[2])//2),str((b[1]+b[3])//2))

def expect_id(id,text,timeout=35,contains=False):
    def match(n):
        values=(n.get("text",""),n.get("content-desc",""))
        return any(text in v if contains else text==v for v in values)
    find_id(id,timeout,match)
    print("PASS",id,text,flush=True)

def recipe_scroll(direction):
    wm=adb("shell","wm","size")
    w,h=map(int,re.findall(r"(\d+)x(\d+)",wm)[-1])
    # Moderate moves keep neighboring content visible and avoid the native tab bar.
    a,b=(.71,.41) if direction=="down" else (.38,.72)
    adb("shell","input","swipe",str(w//2),str(int(h*a)),str(w//2),str(int(h*b)),"420")

def recipe_visible(id,direction="down"):
    # A detail photo pushes nutrition/ingredients below the first viewport.
    # Check exact target identity before scrolling; don't retry a tap or change values.
    for attempt in range(7):
        try:
            return find_id(id,timeout=5)
        except RuntimeError:
            if attempt==6:
                # Only synthetic native recipe IDs are logged; no web/member content.
                nodes=[]
                for node in smoke.dump().iter("node"):
                    rid=node.get("resource-id","").split("/")[-1]
                    if rid.startswith(("recipe-","recipes-")):
                        nodes.append((rid,node.get("text","")[:80],node.get("bounds","")))
                print("Recipe UI diagnostics",nodes,flush=True)
                raise
            recipe_scroll(direction)
    raise AssertionError("unreachable")

def recipe_expect(id,text,direction="down"):
    recipe_visible(id,direction)
    expect_id(id,text,timeout=12)

def recipe_tap(id,direction="up"):
    recipe_visible(id,direction)
    tap_id(id)

def gone(id,timeout=20):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        try:
            if not any(n.get("resource-id") in (id,PKG+":id/"+id) and bounds(n) for n in smoke.dump().iter("node")):return
        except (smoke.ET.ParseError,subprocess.SubprocessError):pass
        time.sleep(.5)
    raise RuntimeError("Still visible: "+id)

def start():
    adb("shell","am","start","-W","-n",PKG+"/.MainActivity")

def switch_language(current,expected):
    expect_id("language-switch",current)
    tap_id("language-switch")
    # Do not retry a toggle blindly: a second tap could undo a successful switch.
    expect_id("language-switch",expected)
    time.sleep(2)
    expect_id("language-switch",expected)
    print("PASS language selection stable across fresh UI observations",flush=True)

def open_voice():
    tap_id("voice-open")
    expect_id("voice-listen","Start microphone" if language=="en" else "Mikrofonu aç")

def command(index,example):
    open_voice()
    # Never match the text field placeholder. Click the explicit example button ID.
    expect_id("voice-example-"+str(index),example)
    tap_id("voice-example-"+str(index))
    expect_id("voice-command-input",example)
    tap_id("voice-run")
    gone("voice-run")

def verify_review_and_override():
    """Example selection is a draft, cancellation and reopening must discard it."""
    open_voice()
    tap_id("voice-example-3")
    expect_id("voice-command-input","Start 60 seconds")
    expect_id("voice-run","Run command")
    # Replace the pending timer command before execution.
    tap_id("voice-example-2")
    expect_id("voice-command-input","Open favorites")
    expect_id("voice-run","Run command")
    tap_id("voice-run")
    gone("voice-run")
    expect_id("catalog-count","1 exercise")

    open_voice()
    # Android can expose the placeholder instead of an empty value. Reject the
    # previous draft explicitly without depending on placeholder presentation.
    find_id("voice-command-input",predicate=lambda n: all(
        v not in ("Open favorites","Start 60 seconds")
        for v in (n.get("text",""),n.get("content-desc",""))))
    tap_id("voice-example-3")
    expect_id("voice-command-input","Start 60 seconds")
    expect_id("voice-run","Run command")
    adb("shell","input","keyevent","4")
    gone("voice-run")
    expect_id("catalog-count","1 exercise")
    tap_id("tab-timer")
    expect_id("timer-status","Rest between sets")
    tap_id("tab-catalog")

    open_voice()
    find_id("voice-command-input",predicate=lambda n: all(
        v not in ("Open favorites","Start 60 seconds")
        for v in (n.get("text",""),n.get("content-desc",""))))
    tap_id("voice-example-0")
    expect_id("voice-command-input","Open exercises")
    expect_id("voice-run","Run command")
    tap_id("voice-run")
    gone("voice-run")
    expect_id("catalog-heading","Exercise library")
    tap_id("catalog-all")
    expect_id("catalog-count","680 exercises")
    print("PASS explicit review, example replacement, cancel and fresh panel; timer unchanged",flush=True)

def wait_default_network(connected,timeout=50):
    """Require actual Android default-network state, not just a successful svc call."""
    end=time.monotonic()+timeout
    last="unreadable"
    while time.monotonic()<end:
        try:
            report=adb("shell","dumpsys","connectivity",timeout=12)
            match=re.search(r"(?m)^\s*Active default network:\s*(\S+)\s*$",report)
            if match:
                last=match.group(1).lower()
                if connected and last.isdecimal() and int(last)>0:
                    return
                if not connected and last in ("none","null"):
                    return
        except subprocess.SubprocessError:
            pass
        time.sleep(1)
    raise RuntimeError(f"Default network did not become {'connected' if connected else 'disconnected'} (last: {last})")

def verify_offline_catalog():
    """Disposable emulator only; always restore both radios even after failed assertions."""
    assert adb("shell","getprop","ro.kernel.qemu").strip()=="1"
    try:
        adb("shell","svc","wifi","disable")
        adb("shell","svc","data","disable")
        wait_default_network(False)
        smoke.snapshot("en-catalog")
        command(1,"Search for Barbell Squat")
        # The app normalizes search text to lowercase; exercise identity and visible title are unchanged.
        expect_id("catalog-search","barbell squat");expect_id("catalog-favorite-barbell-squat","Barbell Squat add to favorites")
        tap_id("catalog-favorite-barbell-squat");expect_id("catalog-favorite-barbell-squat","Barbell Squat remove from favorites")
        command(2,"Open favorites")
        expect_id("catalog-count","1 exercise");expect_id("catalog-favorite-barbell-squat","Barbell Squat remove from favorites")
        tap_id("catalog-all");expect_id("catalog-count","680 exercises")
        print("PASS command search, exact favorite identity and favorites collection",flush=True)
        print("PASS offline catalog, search, favorite and selection",flush=True)
        tap_id("tab-recipes");expect_id("recipes-count","16 recipes")
        tap_id("recipe-open-banana-oats");expect_id("recipe-detail-heading","Banana oat bowl")
        expect_id("recipe-detail-image","Banana oat bowl illustrative serving photo")
        recipe_expect("recipe-kcal","516 kcal")
        recipe_tap("recipes-back");tap_id("tab-catalog")
        print("PASS offline recipe library and recipe details",flush=True)
    finally:
        errors=[]
        for radio in ("wifi","data"):
            try:
                adb("shell","svc",radio,"enable",timeout=20)
            except subprocess.SubprocessError as exc:
                errors.append(f"{radio}: {type(exc).__name__}")
        if errors:
            raise RuntimeError("Failed to restore emulator network: "+", ".join(errors))
        wait_default_network(True)
    expect_id("catalog-count","680 exercises")
    print("PASS default network restored; native catalog remains accessible",flush=True)

def verify_timer_command():
    """Use screen evidence during countdown; UIAutomator requires an idle window."""
    open_voice()
    expect_id("voice-example-3","Start 60 seconds")
    tap_id("voice-example-3")
    expect_id("voice-command-input","Start 60 seconds")
    tap_id("voice-run")
    started=time.monotonic()
    # A live countdown changes accessibility nodes too frequently for UIAutomator.
    # Prove that a real timer was shown and decreased using fresh screenshots.
    def read_clock(name):
        for attempt in range(3):
            try:
                value=smoke.clock_seconds(f"{name}-{attempt}")
                if 0<value<60:
                    return value
            except (AssertionError,subprocess.SubprocessError):
                pass
            time.sleep(1)
        raise RuntimeError("Could not read active countdown: "+name)
    time.sleep(3)
    first=read_clock("voice-timer-first")
    time.sleep(4)
    second=read_clock("voice-timer-second")
    assert 0<second<first<60,(first,second)
    print("PASS voice timer countdown from fresh screenshots",first,second,flush=True)
    # Wait until the dynamic view stops changing, then resume ID-based assertions.
    # Reset must change the completed clock from 00:00 back to 01:00.
    time.sleep(max(0,65-(time.monotonic()-started)))
    gone("voice-run")
    expect_id("timer-heading","Rest timer")
    expect_id("timer-clock","00:00")
    expect_id("timer-status","Rest complete")
    command(4,"Reset timer")
    expect_id("timer-clock","01:00")
    expect_id("timer-status","Rest between sets")
    print("PASS voice timer completion and reset",flush=True)

def verify_recipes():
    """Exercise native recipe UI, quantity scaling and saved favorites."""
    tap_id("tab-recipes")
    expect_id("recipes-heading","Tarifler")
    expect_id("recipes-count","16 tarif")
    tap_id("recipes-category-breakfast")
    expect_id("recipes-count","4 tarif")
    tap_id("recipe-open-banana-oats")
    expect_id("recipe-detail-heading","Muzlu yulaf kasesi")
    expect_id("recipe-detail-image","Muzlu yulaf kasesi örnek sunum görseli")
    recipe_expect("recipe-serving-count","1")
    recipe_expect("recipe-kcal","516 kcal")
    recipe_expect("recipe-protein","17,8 g")
    recipe_tap("recipe-serving-plus","up")
    recipe_expect("recipe-serving-count","2","up")
    recipe_expect("recipe-kcal","1033 kcal")
    recipe_expect("recipe-protein","35,6 g")
    recipe_expect("recipe-ingredient-amount-0","120 g")
    recipe_tap("recipe-favorite-banana-oats","up")
    expect_id("recipe-favorite-banana-oats","Muzlu yulaf kasesi favorilerden çıkar")
    recipe_tap("recipes-back","up")
    tap_id("recipes-favorites")
    expect_id("recipes-count","1 tarif")
    adb("shell","am","force-stop",PKG);start()
    tap_id("tab-recipes")
    expect_id("recipes-heading","Tarifler")
    tap_id("recipes-favorites")
    expect_id("recipes-count","1 tarif")
    expect_id("recipe-favorite-banana-oats","Muzlu yulaf kasesi favorilerden çıkar")
    switch_language("Dil: Türkçe. English seç","Language: English. Select Turkish")
    expect_id("recipes-heading","Recipes")
    tap_id("recipes-favorites")
    node=find_id("recipes-search")
    b=bounds(node);adb("shell","input","tap",str((b[0]+b[2])//2),str((b[1]+b[3])//2))
    adb("shell","input","text","chicken%srice")
    adb("shell","input","keyevent","4")
    expect_id("recipes-count","1 recipe")
    expect_id("recipe-open-chicken-rice","Chicken and rice bowl")
    print("PASS recipes browsing, loaded image, USDA macro and portion scaling, favorites persistence, bilingual search",flush=True)

def main():
    global language
    assert adb("shell","getprop","ro.kernel.qemu").strip()=="1"
    start()
    # Begin native language checks in the catalog, not during the initial
    # WebView navigation. Web/native language bridging is a separate test gate.
    expect_id("tab-catalog","Hareketler")
    tap_id("tab-catalog")
    expect_id("catalog-heading","Hareket kütüphanesi")
    language="en"
    switch_language("Dil: Türkçe. English seç","Language: English. Select Turkish")
    expect_id("tab-coach","Coaching");expect_id("tab-catalog","Exercises")
    expect_id("catalog-heading","Exercise library");expect_id("catalog-count","680 exercises")
    verify_offline_catalog()
    verify_review_and_override()
    verify_timer_command()
    # This is a disposable emulator; deny permission rather than recording audio.
    open_voice()
    tap_id("voice-listen")
    try:
        smoke.find("Don't allow",timeout=6);smoke.tap("Don't allow")
    except RuntimeError:
        try:smoke.find("Don’t allow",timeout=4);smoke.tap("Don’t allow")
        except RuntimeError:pass
    smoke.find("Speech recognition is unavailable or permission was denied.",timeout=45,exact=False)
    find_id("voice-command-input")
    smoke.snapshot("voice-fallback")
    adb("shell","input","keyevent","4");gone("voice-run")
    print("PASS microphone denial/unavailable fallback, no speech sample recorded",flush=True)
    adb("shell","am","force-stop",PKG);start()
    expect_id("tab-catalog","Exercises")
    tap_id("tab-catalog")
    expect_id("catalog-heading","Exercise library")
    switch_language("Language: English. Select Turkish","Dil: Türkçe. English seç")
    language="tr"
    expect_id("tab-catalog","Hareketler")
    expect_id("catalog-count","680 hareket")
    command(1,"Hareket ara Barbell Squat")
    expect_id("catalog-search","barbell squat")
    expect_id("catalog-favorite-barbell-squat","Barbell Squat favorilerden çıkar")
    # Test a natural Turkish command via keyboard (ASCII transliteration supported).
    open_voice()
    tap_id("voice-command-input")
    adb("shell","input","text","Bench%spress%shareketini%sbul")
    adb("shell","input","keyevent","4")
    expect_id("voice-command-input","Bench press hareketini bul")
    tap_id("voice-run");gone("voice-run")
    expect_id("catalog-search","bench press")
    print("PASS Turkish command, natural phrasing and language/favorites survive restart",flush=True)
    smoke.snapshot("tr-catalog")
    verify_recipes()
if __name__=="__main__":
    try:main()
    except Exception:
        try:smoke.snapshot("bilingual-failure")
        except Exception:pass
        try:(smoke.out/"failure-ui.xml").write_text(smoke.ET.tostring(smoke.dump(),encoding="unicode"))
        except Exception:pass
        raise

