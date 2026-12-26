#!/usr/bin/env python3
"""Check application exits in the Android device-smoke evidence."""
import argparse
import re
from pathlib import Path

PACKAGE = "com.undefinedathletics.coaching.staging"


def unexpected_exits(text, package=PACKAGE):
    blocks = re.split(r"(?=\s*ApplicationExitInfo #\d+:)", text)
    failures, expected = [], 0
    for block in blocks:
        if "ApplicationExitInfo #" not in block:
            continue
        data = re.search(r"process=(\S+)\s+reason=(\d+)\s+\(([^)]+)\)\s+subreason=(\d+)\s+\(([^)]+)\)", block)
        if not data:
            raise ValueError("Could not parse Android exit information")
        process, reason, reason_label, subreason, detail = data.groups()
        if process != package and not process.startswith(package + ":"):
            # Android system / isolated WebView process entries are distinct
            # from the owning app process. Report them separately if needed.
            continue
        if reason == "10" and subreason == "21":  # explicit force-stop in the test
            expected += 1
        else:
            failures.append((process, reason_label, detail))
    return failures, expected


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exit_info", type=Path)
    args = parser.parse_args()
    text = args.exit_info.read_text()
    if "ACTIVITY MANAGER PROCESS EXIT INFO" not in text or "package: " + PACKAGE not in text:
        raise ValueError("Staging app exit history missing")
    failures, expected = unexpected_exits(text)
    print(f"Expected app force-stops: {expected}")
    for process, reason, detail in failures:
        print(f"FAIL {process}: {reason} / {detail}")
    if failures:
        return 1
    print("PASS: no unexpected staging application process exits")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
