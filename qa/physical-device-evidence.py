#!/usr/bin/env python3
"""Validate completeness of *manual* physical-device QA reports, not hardware attestation."""
import argparse
from datetime import date
import json
from pathlib import Path
import re

REQUIRED = (
    "language_tr_en_persistence", "catalog_offline_search_favorites",
    "speech_tr_live", "speech_en_live", "speech_permission_denied",
    "speech_cancel_background", "speech_review_before_execute",
    "speech_unsupported_fallback", "rest_notification_locked",
    "rest_timer_background_reset", "network_recovery",
    "synthetic_coach_member_access", "photo_permissions",
)
SHA = re.compile(r"[a-f0-9]{64}")
COMMIT = re.compile(r"[a-f0-9]{40}")
def validate(report, platform, artifact, commit, today=None):
    """Reject absent, mismatched, incomplete, simulated or failed reports."""
    today = today or date.today()
    if platform not in ("android", "ios") or not SHA.fullmatch(artifact) or not COMMIT.fullmatch(commit):
        raise ValueError("expected platform, artifact SHA-256 and full source commit required")
    if not isinstance(report, dict) or set(report) != {
        "platform", "physical_device", "model", "os_version", "artifact_sha256",
        "source_commit", "test_date", "delivery_reference", "results",
    }:
        raise ValueError("report schema mismatch")
    if report["platform"] != platform or report["physical_device"] is not True:
        raise ValueError("physical device and expected platform required")
    for key in ("model", "os_version", "delivery_reference"):
        if not isinstance(report[key], str) or not report[key].strip() or len(report[key]) > 200:
            raise ValueError("missing or invalid " + key)
    if re.search(r"simulator|emulator|generic|sdk_gphone", report["model"], re.I):
        raise ValueError("simulated device is not physical evidence")
    if report["artifact_sha256"] != artifact or report["source_commit"] != commit:
        raise ValueError("stale or different candidate evidence")
    if not isinstance(report["test_date"], str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", report["test_date"]):
        raise ValueError("test date must be YYYY-MM-DD")
    if date.fromisoformat(report["test_date"]) > today:
        raise ValueError("test date cannot be in the future")
    results=report["results"]
    if not isinstance(results, dict) or set(results) != set(REQUIRED):
        raise ValueError("all required QA scenarios must be reported exactly once")
    for case, result in results.items():
        if not isinstance(result, dict) or set(result) != {"status", "evidence_reference"}:
            raise ValueError("invalid result for "+case)
        if result["status"] != "pass":
            raise ValueError("not passed: "+case)
        ref=result["evidence_reference"]
        if not isinstance(ref, str) or not ref.strip() or len(ref) > 200 or ref.strip().lower() in {"n/a","none","todo","pending","placeholder"}:
            raise ValueError("missing evidence reference for "+case)
    return len(results)

def strict_json(path):
    def unique(pairs):
        obj={}
        for key,value in pairs:
            if key in obj: raise ValueError("duplicate JSON key: "+key)
            obj[key]=value
        return obj
    return json.loads(path.read_text(), object_pairs_hook=unique)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--android-report",type=Path,required=True)
    p.add_argument("--ios-report",type=Path,required=True)
    p.add_argument("--android-sha256",required=True)
    p.add_argument("--ios-sha256",required=True)
    p.add_argument("--source-commit",required=True)
    a=p.parse_args()
    try:
        for platform,path,digest in (("android",a.android_report,a.android_sha256),("ios",a.ios_report,a.ios_sha256)):
            count=validate(strict_json(path),platform,digest,a.source_commit)
            print(f"PASS {platform}: {count} manually reported scenarios")
    except (ValueError,OSError,TypeError) as exc:
        p.exit(1,f"BLOCKED: {exc}\n")
    print("Manual-report completeness only. Human review of evidence and signature checks still required.")
if __name__=="__main__":main()
