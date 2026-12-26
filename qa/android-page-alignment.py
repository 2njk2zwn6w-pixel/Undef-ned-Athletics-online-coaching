#!/usr/bin/env python3
"""Verify 16 KiB ELF and packaging alignment in built Android APK/AAB files.

Does not replace runtime testing on a device with 16 KiB pages.
BundleConfig field numbers follow bundletool 1.18.1 config.proto.
"""
import argparse
import collections
import struct
import zipfile
from pathlib import Path

PAGE = 16 * 1024
ABIS = {"arm64-v8a", "x86_64"}


def load_segments(data):
    if data[:4] != b"\x7fELF" or data[4:6] not in (
        b"\x01\x01", b"\x01\x02", b"\x02\x01", b"\x02\x02"
    ):
        raise ValueError("invalid ELF header")
    endian = "<" if data[5] == 1 else ">"

    def read(fmt, offset):
        return struct.unpack_from(endian + fmt, data, offset)[0]

    if data[4] == 2:
        start, size, count = read("Q", 32), read("H", 54), read("H", 56)
        offsets, fmt = (8, 16, 48), "Q"
    else:
        start, size, count = read("I", 28), read("H", 42), read("H", 44)
        offsets, fmt = (4, 8, 28), "I"
    return [
        tuple(read(fmt, start + i * size + offset) for offset in offsets)
        for i in range(count)
        if read("I", start + i * size) == 1
    ]


def varint(data, pos):
    result = shift = 0
    while True:
        b = data[pos]
        pos += 1
        result |= (b & 127) << shift
        if b < 128:
            return result, pos
        shift += 7
        if shift >= 70:
            raise ValueError("invalid protobuf varint")


def protobuf_fields(data):
    pos, fields = 0, collections.defaultdict(list)
    while pos < len(data):
        key, pos = varint(data, pos)
        number, wire = key >> 3, key & 7
        if wire == 0:
            value, pos = varint(data, pos)
        elif wire == 2:
            length, pos = varint(data, pos)
            end = pos + length
            if end > len(data):
                raise ValueError("truncated protobuf field")
            value, pos = data[pos:end], end
        elif wire in (1, 5):
            length = 8 if wire == 1 else 4
            value, pos = data[pos:pos + length], pos + length
        else:
            raise ValueError(f"unsupported protobuf wire type {wire}")
        fields[number].append(value)
    return fields


def audit(path):
    counts, errors = collections.Counter(), []
    with zipfile.ZipFile(path) as package, path.open("rb") as raw:
        for info in package.infolist():
            parts = info.filename.split("/")
            if len(parts) < 3 or parts[-3] != "lib" or not parts[-1].endswith(".so"):
                continue
            abi = parts[-2]
            if abi not in ABIS:
                continue
            counts[abi, "ELF"] += 1
            segments = load_segments(package.read(info))
            if not segments or any(
                alignment < PAGE or offset % PAGE != address % PAGE
                for offset, address, alignment in segments
            ):
                errors.append(f"ELF misalignment: {info.filename}")
            if path.suffix == ".apk" and info.compress_type == zipfile.ZIP_STORED:
                raw.seek(info.header_offset)
                header = struct.unpack("<IHHHHHIIIHH", raw.read(30))
                if header[0] != 0x04034B50:
                    raise ValueError("invalid ZIP local file header")
                offset = info.header_offset + 30 + header[-2] + header[-1]
                counts[abi, "ZIP"] += 1
                if offset % PAGE:
                    errors.append(f"ZIP misalignment: {info.filename}")
        if path.suffix == ".aab":
            config = protobuf_fields(package.read("BundleConfig.pb"))
            optimizations = protobuf_fields(config[2][0])
            native = protobuf_fields(optimizations[2][0])
            # UncompressNativeLibraries.enabled=1, alignment=2 (PAGE_ALIGNMENT_16K).
            if native[1] != [1] or native[2] != [2]:
                errors.append("BundleConfig lacks enabled 16 KiB native library alignment")
            else:
                print("  AAB: PAGE_ALIGNMENT_16K, enabled")
    for abi in sorted(ABIS):
        if not counts[abi, "ELF"]:
            errors.append(f"missing {abi} libraries")
    print(f"{path.name}: {dict(counts)}")
    for error in errors:
        print(f"  FAIL {error}")
    return not errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("packages", type=Path, nargs="+")
    args = parser.parse_args()
    results = [audit(path) for path in args.packages]
    print("PASS" if all(results) else "FAIL")
    return 0 if all(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
