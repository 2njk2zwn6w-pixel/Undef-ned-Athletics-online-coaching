#!/usr/bin/env python3
"""Audit built staging packages, not source configuration or store approval."""
import argparse
import plistlib
import re
import struct
import zipfile
from pathlib import Path

STAGING_ID = "com.undefinedathletics.coaching.staging"
STAGING_ORIGIN = b"https://undef-ned-athletics-online-coaching-staging.up.railway.app"
ANDROID_TARGET = 36
IOS_SDK_MIN = 26
FORBIDDEN_PERMISSIONS = {
    "android.permission.ACCESS_FINE_LOCATION",
    "android.permission.ACCESS_COARSE_LOCATION", "android.permission.SYSTEM_ALERT_WINDOW",
    "android.permission.READ_EXTERNAL_STORAGE", "android.permission.WRITE_EXTERNAL_STORAGE",
    "android.permission.SCHEDULE_EXACT_ALARM", "android.permission.USE_EXACT_ALARM",
    "com.google.android.c2dm.permission.RECEIVE",
}
PRIVACY_TYPES = {"NSPrivacyCollectedDataType" + kind for kind in (
    "Name", "EmailAddress", "UserID", "Health", "Fitness", "PhotosorVideos",
    "EmailsOrTextMessages", "OtherUserContent", "GameplayContent",
)}


def require(condition, message):
    if not condition:
        raise ValueError(message)
    print("PASS", message)


def axml_tags(data):
    """Read element attributes from an Android binary XML manifest."""
    u16 = lambda p: struct.unpack_from("<H", data, p)[0]
    u32 = lambda p: struct.unpack_from("<I", data, p)[0]
    if u16(0) != 3 or u32(4) != len(data):
        raise ValueError("invalid AXML header")
    strings = []
    tags = []

    def length8(pos):
        first = data[pos]
        return (((first & 127) << 8) | data[pos + 1], pos + 2) if first & 128 else (first, pos + 1)

    def length16(pos):
        first = u16(pos)
        return (((first & 32767) << 16) | u16(pos + 2), pos + 4) if first & 32768 else (first, pos + 2)

    def string(index):
        return strings[index] if 0 <= index < len(strings) else None

    pos = u16(2)
    while pos < len(data):
        kind, header, size = u16(pos), u16(pos + 2), u32(pos + 4)
        if header < 8 or size < header or pos + size > len(data):
            raise ValueError("invalid AXML chunk")
        if kind == 1:
            count, flags, start = u32(pos + 8), u32(pos + 16), u32(pos + 20)
            for index in range(count):
                p = pos + start + u32(pos + header + 4 * index)
                if flags & 256:
                    _, p = length8(p)
                    n, p = length8(p)
                    strings.append(data[p:p + n].decode("utf8"))
                else:
                    n, p = length16(p)
                    strings.append(data[p:p + 2 * n].decode("utf-16le"))
        elif kind == 0x102:
            name = string(u32(pos + 20))
            offset, width, count = u16(pos + 24), u16(pos + 26), u16(pos + 28)
            if width < 20 or pos + 16 + offset + width * count > pos + size:
                raise ValueError("invalid AXML attributes")
            attrs = {}
            for index in range(count):
                p = pos + 16 + offset + width * index
                key, raw = string(u32(p + 4)), string(u32(p + 8))
                dtype, value = data[p + 15], u32(p + 16)
                attrs[key] = raw if raw is not None else (
                    string(value) if dtype == 3 else bool(value) if dtype == 18 else value
                )
            tags.append((name, attrs))
        pos += size
    return tags


def audit_android(path):
    with zipfile.ZipFile(path) as package:
        tags = axml_tags(package.read("AndroidManifest.xml"))
        main = next(a for tag, a in tags if tag == "manifest")
        sdk = next(a for tag, a in tags if tag == "uses-sdk")
        app = next(a for tag, a in tags if tag == "application")
        permissions = {a.get("name") for t, a in tags if t.startswith("uses-permission")}
        bundle = package.read("assets/index.android.bundle")
        native_speech = any(b"UndefinedVoiceModule" in package.read(n) for n in package.namelist() if n.endswith(".dex"))
    require(main.get("package") == STAGING_ID, "Android staging package identity")
    require(sdk["targetSdkVersion"] >= ANDROID_TARGET, f"Android target SDK >= {ANDROID_TARGET}")
    require(app.get("allowBackup") is False, "Android backup disabled")
    require(app.get("debuggable") in (None, False), "Android release is not debuggable")
    require(app.get("usesCleartextTraffic") in (None, False), "Android does not explicitly enable cleartext traffic")
    require(not permissions.intersection(FORBIDDEN_PERMISSIONS), "Android blocked permissions absent")
    require("android.permission.POST_NOTIFICATIONS" in permissions, "Android notification permission declared")
    require("android.permission.RECORD_AUDIO" in permissions and native_speech, "Android explicit microphone permission and native voice module present")
    require(STAGING_ORIGIN in bundle, "Android bundle contains staging origin")


def audit_ios(app_dir):
    info = plistlib.loads((app_dir / "Info.plist").read_bytes())
    privacy = plistlib.loads((app_dir / "PrivacyInfo.xcprivacy").read_bytes())
    bundle = (app_dir / "main.jsbundle").read_bytes()
    sdk_name = info.get("DTSDKName", "")
    sdk = re.fullmatch(r"iphonesimulator(\d+)(?:\.\d+)*", sdk_name)
    require(info.get("CFBundleIdentifier") == STAGING_ID, "iOS staging package identity")
    require(info.get("CFBundleSupportedPlatforms") == ["iPhoneSimulator"], "iOS package is simulator-only")
    require(sdk and int(sdk.group(1)) >= IOS_SDK_MIN, f"iOS simulator SDK >= {IOS_SDK_MIN}")
    require(info.get("NSAppTransportSecurity", {}).get("NSAllowsArbitraryLoads", False) is False,
            "iOS arbitrary network loads not enabled")
    for key in ("NSCameraUsageDescription", "NSPhotoLibraryUsageDescription", "NSMicrophoneUsageDescription", "NSSpeechRecognitionUsageDescription"):
        require(bool(info.get(key)), f"iOS {key} present")
    require(privacy.get("NSPrivacyTracking") is False, "iOS app manifest declares no tracking")
    require(not privacy.get("NSPrivacyTrackingDomains"), "iOS app manifest declares no tracking domains")
    rows = privacy.get("NSPrivacyCollectedDataTypes", [])
    require(PRIVACY_TYPES.issubset({row["NSPrivacyCollectedDataType"] for row in rows}),
            "iOS draft privacy inventory categories present")
    require(all(row.get("NSPrivacyCollectedDataTypeLinked") is True
                and row.get("NSPrivacyCollectedDataTypeTracking") is False
                and "NSPrivacyCollectedDataTypePurposeAppFunctionality" in row.get("NSPrivacyCollectedDataTypePurposes", [])
                for row in rows if row["NSPrivacyCollectedDataType"] in PRIVACY_TYPES),
            "iOS draft privacy inventory flags match expected functionality")
    require(STAGING_ORIGIN in bundle, "iOS bundle contains staging origin")
    require(b"UndefinedVoiceModule" in (app_dir / info["CFBundleExecutable"]).read_bytes(), "iOS native voice module linked")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apk", type=Path, required=True)
    parser.add_argument("--ios-app", type=Path, required=True)
    args = parser.parse_args()
    audit_android(args.apk)
    audit_ios(args.ios_app)
    print("PASS staging artifact policy; does not establish runtime or final store compliance")


if __name__ == "__main__":
    main()
