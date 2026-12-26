#!/usr/bin/env python3
"""Fail-closed first gate for actual distribution candidates.

A pass is NOT store approval: validate the final signed package, provisioning,
privacy declarations and real-device behavior separately before submission.
Run on a machine with JDK/bundletool and macOS for iOS signature verification.
"""
import argparse
import hashlib
import ipaddress
import os
import plistlib
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET
import zipfile
from urllib.parse import urlparse
from pathlib import Path

ANDROID_NS = "{http://schemas.android.com/apk/res/android}"
STAGING_ORIGIN = b"https://undef-ned-athletics-online-coaching-staging.up.railway.app"
FORBIDDEN_ANDROID = {"android.permission.ACCESS_FINE_LOCATION","android.permission.ACCESS_COARSE_LOCATION",
                     "android.permission.SYSTEM_ALERT_WINDOW","android.permission.READ_EXTERNAL_STORAGE",
                     "android.permission.WRITE_EXTERNAL_STORAGE","android.permission.SCHEDULE_EXACT_ALARM",
                     "android.permission.USE_EXACT_ALARM"}
def approved_origin(value):
    parsed=urlparse(value)
    if parsed.scheme!="https" or not parsed.hostname or parsed.username or parsed.password or parsed.port or parsed.path not in ("","/") or parsed.query or parsed.fragment:
        raise ValueError("explicit HTTPS production origin required")
    host=parsed.hostname
    try: ipaddress.ip_address(host)
    except ValueError: pass
    else: raise ValueError("production origin must use an approved DNS hostname")
    if any(token in re.split(r"[.\-_]",host.lower()) for token in ("staging","test","debug","preview","dev","localhost")) or host.endswith((".invalid",".local",".localhost")):
        raise ValueError("a staging/test origin cannot be used for a store candidate")
    return ("https://"+host).encode()
def verify_origin(bundle, expected_origin):
    origin=approved_origin(expected_origin)
    if STAGING_ORIGIN in bundle or origin not in bundle:
        raise ValueError("binary has staging origin or lacks approved production origin")



def run(*args):
    return subprocess.check_output(args, stderr=subprocess.STDOUT, text=True,
                                   env={**os.environ, "LC_ALL": "C"})


def normalized_fingerprint(value):
    norm = value.replace(":", "").strip().lower()
    if not re.fullmatch(r"[0-9a-f]{64}", norm):
        raise ValueError("an independently verified SHA-256 certificate fingerprint is required")
    return norm


def reject_test_id(identifier):
    if not identifier or re.search(r"(^|[.\-_])(staging|test|debug|preview|dev)([.\-_]|$)",
                                   identifier, re.I):
        raise ValueError("test/staging package identifier is not a store candidate")


def android_preflight(aab, expected_id, expected_fingerprint, bundletool, expected_origin):
    if aab.suffix.lower() != ".aab":
        raise ValueError("Google Play candidate must be an AAB, not an APK")
    # Reject a known staging identity even before requiring a bundletool install.
    with zipfile.ZipFile(aab) as z:
        manifest = z.read("base/manifest/AndroidManifest.xml")
        if b"com.undefinedathletics.coaching.staging" in manifest:
            raise ValueError("staging AAB must never be submitted")
        verify_origin(z.read("base/assets/index.android.bundle"),expected_origin)
    cert = run("keytool", "-J-Duser.language=en", "-printcert", "-jarfile", str(aab))
    if "CN=Android Debug" in cert:
        raise ValueError("debug-signed AAB must never be submitted")
    fingerprints = re.findall(r"SHA256:\s*([0-9A-Fa-f:]+)", cert)
    if not fingerprints or normalized_fingerprint(fingerprints[0]) != normalized_fingerprint(expected_fingerprint):
        raise ValueError("AAB certificate does not match the explicitly approved upload certificate")
    reject_test_id(expected_id)
    # Verify actual archive signature and BundleConfig/manifest with official tools.
    signature = run("jarsigner", "-J-Duser.language=en", "-verify", str(aab))
    if "jar verified." not in signature.lower() or "unsigned entries" in signature.lower():
        raise ValueError("AAB signature verification failed or archive has unsigned entries")
    run("java", "-jar", str(bundletool), "validate", "--bundle=" + str(aab))
    xml = run("java", "-jar", str(bundletool), "dump", "manifest", "--bundle=" + str(aab))
    root = ET.fromstring(xml)
    package_id = root.get("package")
    reject_test_id(package_id)
    if package_id != expected_id:
        raise ValueError("AAB package identifier does not match explicit store identifier")
    sdk = root.find("uses-sdk")
    if sdk is None or int(sdk.get(ANDROID_NS + "targetSdkVersion", "0")) < 36:
        raise ValueError("AAB target SDK below configured minimum")
    permissions={n.get(ANDROID_NS+"name") for n in root if n.tag.startswith("uses-permission")}
    if permissions & FORBIDDEN_ANDROID or "android.permission.RECORD_AUDIO" not in permissions:
        raise ValueError("Android permission inventory does not match the approved voice-enabled app")
    app = root.find("application")
    if app is None or app.get(ANDROID_NS + "debuggable", "false") != "false":
        raise ValueError("AAB application must not be debuggable")
    # Run the same ELF/AAB page alignment audit required of the tested package.
    import runpy
    alignment=runpy.run_path(str(Path(__file__).with_name("android-page-alignment.py")))
    aligned=alignment["audit"](aab)
    if not aligned: raise ValueError("Android 16 KiB alignment audit failed")
    print("PASS Android candidate identity, upload certificate, production origin and archive preflight")


def ios_preflight(ipa, expected_id, expected_fingerprint, expected_origin):
    if ipa.suffix.lower() != ".ipa" or not ipa.is_file():
        raise ValueError("App Store candidate must be a device IPA, not a simulator .app")
    reject_test_id(expected_id)
    expected = normalized_fingerprint(expected_fingerprint)
    with zipfile.ZipFile(ipa) as archive:
        info_paths = [n for n in archive.namelist()
                      if re.fullmatch(r"Payload/[^/]+\.app/Info\.plist", n)]
        if len(info_paths) != 1:
            raise ValueError("IPA must contain exactly one primary device app")
        info = plistlib.loads(archive.read(info_paths[0]))
        actual = info.get("CFBundleIdentifier")
        reject_test_id(actual)
        if actual != expected_id or info.get("CFBundleSupportedPlatforms") != ["iPhoneOS"]:
            raise ValueError("IPA identifier or device platform does not match explicit configuration")
        # Require macOS native verifier; do not claim a Linux-only plist check verifies signing.
        prefix = info_paths[0].rsplit("/", 1)[0]
        verify_origin(archive.read(prefix + "/main.jsbundle"),expected_origin)
        sdk=re.fullmatch(r"iphoneos(\d+)(?:\.\d+)*",info.get("DTSDKName",""))
        if not sdk or int(sdk.group(1))<26: raise ValueError("unsupported iOS device SDK")
        if any(not info.get(k) for k in ("NSCameraUsageDescription","NSPhotoLibraryUsageDescription","NSMicrophoneUsageDescription","NSSpeechRecognitionUsageDescription")):
            raise ValueError("required usage descriptions are missing")
        if info.get("NSAppTransportSecurity",{}).get("NSAllowsArbitraryLoads",False):
            raise ValueError("arbitrary network loads must not be enabled")
        manifest=plistlib.loads(archive.read(prefix+"/PrivacyInfo.xcprivacy"))
        if manifest.get("NSPrivacyTracking") is not False or manifest.get("NSPrivacyTrackingDomains"):
            raise ValueError("privacy manifest conflicts with no-tracking policy")
        if prefix + "/embedded.mobileprovision" not in archive.namelist():
            raise ValueError("distribution provisioning profile missing")
    if os.uname().sysname != "Darwin":
        raise ValueError("iOS candidate signature must be verified on macOS")
    with tempfile.TemporaryDirectory() as work:
        # ditto preserves Apple code-bundle symlinks and metadata.
        run("ditto", "-x", "-k", str(ipa), work)
        app = Path(work) / prefix
        run("codesign", "--verify", "--deep", "--strict", str(app))
        detail = run("codesign", "-dvv", str(app))
        if "Authority=Apple Distribution:" not in detail and "Authority=iPhone Distribution:" not in detail:
            raise ValueError("IPA lacks an Apple distribution signing authority")
        cert_prefix = str(Path(work) / "signing-cert-")
        run("codesign", "-d", "--extract-certificates=" + cert_prefix, str(app))
        actual_cert = hashlib.sha256(Path(cert_prefix + "0").read_bytes()).hexdigest()
        if actual_cert != expected:
            raise ValueError("IPA signing certificate fingerprint does not match approved certificate")
        profile = plistlib.loads(subprocess.check_output(["security", "cms", "-D", "-i", str(app / "embedded.mobileprovision")]))
        ent = profile.get("Entitlements", {})
        if ent.get("get-task-allow", True) or profile.get("ProvisionedDevices") or profile.get("ProvisionsAllDevices"):
            raise ValueError("provisioning profile is not App Store distribution")
        if not ent.get("application-identifier", "").endswith("." + expected_id):
            raise ValueError("distribution profile identifier mismatch")
    print("PASS iOS candidate identity, distribution certificate and provisioning preflight")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="platform", required=True)
    android = sub.add_parser("android")
    android.add_argument("artifact", type=Path)
    android.add_argument("--expected-id", required=True)
    android.add_argument("--certificate-sha256", required=True)
    android.add_argument("--bundletool", type=Path, required=True)
    android.add_argument("--expected-origin", required=True)
    ios = sub.add_parser("ios")
    ios.add_argument("artifact", type=Path)
    ios.add_argument("--expected-id", required=True)
    ios.add_argument("--certificate-sha256", required=True)
    ios.add_argument("--expected-origin", required=True)
    a = p.parse_args()
    try:
        if a.platform == "android":
            android_preflight(a.artifact.resolve(), a.expected_id, a.certificate_sha256, a.bundletool.resolve(), a.expected_origin)
        else:
            ios_preflight(a.artifact.resolve(), a.expected_id, a.certificate_sha256, a.expected_origin)
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError) as exc:
        p.exit(1, f"BLOCKED: {exc}\n")


if __name__ == "__main__":
    main()
