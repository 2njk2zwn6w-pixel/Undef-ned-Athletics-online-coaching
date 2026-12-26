#!/usr/bin/env python3
"""Fail-closed first gate for actual distribution candidates.

A pass is NOT store approval: validate the final signed package, provisioning,
privacy declarations and real-device behavior separately before submission.
Run on a machine with JDK/bundletool and macOS for iOS signature verification.
"""
import argparse
import hashlib
import os
import plistlib
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ANDROID_NS = "{http://schemas.android.com/apk/res/android}"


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


def android_preflight(aab, expected_id, expected_fingerprint, bundletool):
    if aab.suffix.lower() != ".aab":
        raise ValueError("Google Play candidate must be an AAB, not an APK")
    # Reject a known staging identity even before requiring a bundletool install.
    with zipfile.ZipFile(aab) as z:
        manifest = z.read("base/manifest/AndroidManifest.xml")
        if b"com.undefinedathletics.coaching.staging" in manifest:
            raise ValueError("staging AAB must never be submitted")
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
    app = root.find("application")
    if app is None or app.get(ANDROID_NS + "debuggable", "false") != "false":
        raise ValueError("AAB application must not be debuggable")
    print("PASS Android candidate identity, upload certificate and archive preflight")


def ios_preflight(ipa, expected_id, expected_fingerprint):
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
    ios = sub.add_parser("ios")
    ios.add_argument("artifact", type=Path)
    ios.add_argument("--expected-id", required=True)
    ios.add_argument("--certificate-sha256", required=True)
    a = p.parse_args()
    try:
        if a.platform == "android":
            android_preflight(a.artifact.resolve(), a.expected_id, a.certificate_sha256, a.bundletool.resolve())
        else:
            ios_preflight(a.artifact.resolve(), a.expected_id, a.certificate_sha256)
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError) as exc:
        p.exit(1, f"BLOCKED: {exc}\n")


if __name__ == "__main__":
    main()
