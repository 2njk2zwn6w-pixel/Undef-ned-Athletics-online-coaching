"""Permission and delivery test for local rest timer on disposable Android emulator."""
import re,time,runpy
from pathlib import Path
from importlib.machinery import SourceFileLoader
from importlib.util import spec_from_loader,module_from_spec
spec=spec_from_loader("device_smoke",SourceFileLoader("device_smoke",str(Path(__file__).with_name("android-smoke.py"))))
smoke=module_from_spec(spec);spec.loader.exec_module(smoke)
adb=smoke.adb;tap=smoke.tap;check=smoke.check;snapshot=smoke.snapshot;PKG=smoke.PKG
permission="android.permission.POST_NOTIFICATIONS"
def scroll_bottom():
    adb("shell","input","swipe","160","510","160","170","400")
    adb("shell","input","swipe","160","510","160","170","400")
    time.sleep(.5)
def scroll_top():
    adb("shell","input","swipe","160","170","160","510","400")
    adb("shell","input","swipe","160","170","160","510","400")
    time.sleep(.5)
def permission_button(allow):
    # Android's permission controller localizes text and may use a typographic apostrophe.
    # Prefer the system resource ID, not display text or a guessed coordinate.
    suffix="permission_allow_button" if allow else "permission_deny_button"
    deadline=time.monotonic()+35
    while time.monotonic()<deadline:
        try:
            for node in smoke.dump().iter("node"):
                resource=node.get("resource-id","")
                if "permissioncontroller" not in resource or not resource.endswith("/"+suffix):continue
                if node.get("enabled")!="true":continue
                b=list(map(int,re.findall(r"[0-9]+",node.get("bounds",""))))
                if len(b)==4 and b[2]>b[0] and b[3]>b[1]:
                    adb("shell","input","tap",str((b[0]+b[2])//2),str((b[1]+b[3])//2))
                    return
        except (smoke.ET.ParseError,smoke.subprocess.SubprocessError):pass
        time.sleep(1)
    # The known English button may use either the straight or typographic apostrophe.
    label="Allow" if allow else "Don’t allow"
    tap(label)
def permission_granted():
    dump=adb("shell","dumpsys","package",PKG)
    m=re.search(r"android\.permission\.POST_NOTIFICATIONS:\s*granted=(true|false)",dump)
    assert m,"POST_NOTIFICATIONS runtime permission missing from package dump"
    return m.group(1)=="true"
def active_keys():
    raw=adb("shell","cmd","notification","list")
    assert "Unknown command" not in raw and "Error" not in raw,raw[:120]
    return [line.strip() for line in raw.splitlines() if PKG+"|" in line]
def open_timer():
    adb("shell","am","start","-n",PKG+"/.MainActivity")
    tap("Dinlenme");check("Dinlenme sayacı")
def begin_30():
    scroll_top();tap("30 sn");tap("Başlat")
    time.sleep(2)
    reading=smoke.clock_seconds("05-countdown")
    assert 0<reading<30,reading
def main():
    adb("shell","am","force-stop",PKG)
    adb("shell","pm","revoke",PKG,permission)
    adb("shell","pm","clear-permission-flags",PKG,permission,"user-set","user-fixed")
    open_timer()
    scroll_bottom();tap("Bitiş bildirimi",exact=False)
    permission_button(False);scroll_bottom()
    check("Bildirim izni verilmedi",exact=False)
    assert not permission_granted()
    print("PASS actual notification permission denial",flush=True)
    assert not active_keys()
    begin_30()
    time.sleep(32)
    check("Dinlenme tamamlandı");check("00:00")
    assert not active_keys(),"notification shown despite permission denial"
    snapshot("06-denied-timer-complete")
    print("PASS timer reaches zero with permission denied; no notification",flush=True)
    scroll_bottom();tap("Sıfırla")
    adb("shell","pm","clear-permission-flags",PKG,permission,"user-set","user-fixed")
    scroll_bottom();tap("Bitiş bildirimi",exact=False);permission_button(True)
    scroll_bottom();check("Bitiş bildirimi açık",exact=False)
    assert permission_granted()
    print("PASS actual notification permission grant",flush=True)
    begin_30()
    adb("shell","input","keyevent","KEYCODE_HOME")
    deadline=time.monotonic()+240
    while time.monotonic()<deadline:
        keys=active_keys()
        if keys:break
        time.sleep(5)
    else:raise AssertionError("No active app notification within 240s; Android inexact alarm delivery not verified")
    adb("shell","cmd","statusbar","expand-notifications")
    check("Dinlenme tamamlandı",exact=False)
    check("Hazırsan bir sonraki setine geçebilirsin.",exact=False)
    snapshot("07-background-notification")
    print("PASS app-specific local notification after backgrounded countdown",flush=True)
    adb("shell","cmd","statusbar","collapse")
    adb("shell","am","force-stop",PKG)
    open_timer()
    assert not active_keys(),"old notification remained after force-stop; cancellation check is ambiguous"
    scroll_bottom();tap("Bitiş bildirimi",exact=False)
    scroll_bottom();check("Bitiş bildirimi açık",exact=False)
    begin_30()
    smoke.tap_reset_while_running()
    scroll_top();check("Set arası dinlenme");check("00:30")
    adb("shell","input","keyevent","KEYCODE_HOME")
    time.sleep(50)
    assert not active_keys(),"notification delivered after reset"
    print("PASS reset cancels scheduled notification over 50s observation",flush=True)
try:
    main()
except Exception:
    try:snapshot("notification-failure")
    except Exception:pass
    raise
finally:
    try:adb("shell","cmd","statusbar","collapse")
    except Exception:pass

