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
    while time.monotonic()<end:
        try:
            for node in smoke.dump().iter("node"):
                if node.get("resource-id") in (id,PKG+":id/"+id) and bounds(node) and predicate(node):
                    return node
        except (smoke.ET.ParseError,subprocess.SubprocessError):pass
        time.sleep(.5)
    raise RuntimeError("Missing or not ready: "+id)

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
    expect_id("language-switch",expected)

def open_voice():
    tap_id("voice-open")
    expect_id("voice-listen","Start microphone" if language=="en" else "Mikrofonu aç")

def command(index,example,wait_for_close=True):
    open_voice()
    # Never match the text field placeholder. Click the explicit example button ID.
    expect_id("voice-example-"+str(index),example)
    tap_id("voice-example-"+str(index))
    expect_id("voice-command-input",example)
    tap_id("voice-run")
    if wait_for_close:gone("voice-run")

def main():
    global language
    assert adb("shell","getprop","ro.kernel.qemu").strip()=="1"
    start()
    language="en"
    switch_language("Dil: Türkçe. English seç","Language: English. Select Turkish")
    expect_id("tab-coach","Coaching");expect_id("tab-catalog","Exercises")
    tap_id("tab-catalog");expect_id("catalog-heading","Exercise library");expect_id("catalog-count","680 exercises")
    smoke.snapshot("en-catalog")
    command(1,"Search for Barbell Squat")
    # The app normalizes search text to lowercase; exercise identity and visible title are unchanged.
    expect_id("catalog-search","barbell squat");expect_id("catalog-favorite-barbell-squat","Barbell Squat add to favorites")
    tap_id("catalog-favorite-barbell-squat");expect_id("catalog-favorite-barbell-squat","Barbell Squat remove from favorites")
    command(2,"Open favorites")
    expect_id("catalog-count","1 exercise");expect_id("catalog-favorite-barbell-squat","Barbell Squat remove from favorites")
    tap_id("catalog-all");expect_id("catalog-count","680 exercises")
    print("PASS command search, exact favorite identity and favorites collection",flush=True)
    # The clock changes every second, so UIAutomator cannot provide a fresh idle
    # accessibility tree. Verify the real countdown on screenshots instead.
    command(3,"Start 60 seconds",wait_for_close=False)
    time.sleep(3)
    first=smoke.clock_seconds("timer-running-first")
    time.sleep(4)
    second=smoke.clock_seconds("timer-running-second")
    assert 0 < second < first < 60,(first,second)
    print("PASS timer ticking after voice command",first,second,flush=True)
    # Wait for completion, then return to exact accessibility assertions.
    # The same command must correctly reset the completed 60-second timer.
    time.sleep(second+3)
    gone("voice-run")
    expect_id("timer-heading","Rest timer")
    expect_id("timer-clock","00:00")
    expect_id("timer-status","Rest complete")
    smoke.snapshot("timer-completed")
    command(4,"Reset timer")
    expect_id("timer-clock","01:00");expect_id("timer-status","Rest between sets")
    print("PASS command timer start and reset",flush=True)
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
    switch_language("Language: English. Select Turkish","Dil: Türkçe. English seç")
    language="tr"
    expect_id("tab-catalog","Hareketler")
    tap_id("tab-catalog");expect_id("catalog-count","680 hareket")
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
if __name__=="__main__":
    try:main()
    except Exception:
        smoke.snapshot("bilingual-failure")
        try:(smoke.out/"failure-ui.xml").write_text(smoke.ET.tostring(smoke.dump(),encoding="unicode"))
        except Exception:pass
        raise
