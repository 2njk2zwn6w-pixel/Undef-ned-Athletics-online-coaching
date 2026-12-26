"""Staging emulator: bilingual state, textual voice-intent dispatch and safe mic fallback.
No actual voice sample, no account sign in, no data writes.
"""
import time, re
from pathlib import Path
from importlib.util import spec_from_file_location,module_from_spec
spec=spec_from_file_location("device_smoke",Path(__file__).with_name("android-smoke.py"))
smoke=module_from_spec(spec);spec.loader.exec_module(smoke)
adb=smoke.adb;tap=smoke.tap;check=smoke.check
PKG=smoke.PKG
def start():
    adb("shell","am","start","-n",PKG+"/.MainActivity")
def open_voice():
    tap("Voice command");check("Start microphone")
def command(example):
    open_voice()
    tap(example)
    tap("Run command")
def main():
    assert adb("shell","getprop","ro.kernel.qemu").strip()=="1"
    start()
    tap("Dil: Türkçe. English seç")
    check("Coaching");check("Exercises")
    tap("Exercises");check("Exercise library");check("680 exercises")
    smoke.snapshot("en-catalog")
    print("PASS English native catalog",flush=True)
    command("Search for Barbell Squat")
    check("Barbell Squat")
    tap("Clear search");check("680 exercises")
    print("PASS command dispatch and clear search",flush=True)
    command("Start 60 seconds")
    check("Rest timer")
    time.sleep(2)
    command("Reset timer")
    check("01:00");check("Rest between sets")
    print("PASS command timer start and reset",flush=True)
    open_voice()
    tap("Start microphone")
    # If the emulator supports on-device STT, exercise OS denial without recording.
    try:
        node=smoke.find("Don't allow",timeout=5)
        tap("Don't allow")
    except RuntimeError:
        try:tap("Don’t allow")
        except RuntimeError:pass
    smoke.find("Speech recognition is unavailable or permission was denied.",timeout=45,exact=False)
    smoke.snapshot("voice-fallback")
    tap("Close")
    print("PASS mic denial/unavailable fallback, no speech sample recorded",flush=True)
    adb("shell","am","force-stop",PKG);start()
    check("Exercises")
    tap("Language: English. Select Turkish")
    check("Hareketler");tap("Hareketler");check("680 hareket")
    print("PASS language survives restart and changes back to Turkish",flush=True)
    smoke.snapshot("tr-catalog")
if __name__=="__main__":
    try:main()
    except Exception:
        smoke.snapshot("bilingual-failure")
        raise
