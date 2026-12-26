#!/usr/bin/env python3
"""Package the unsigned *staging* iPhoneOS build for a separately approved remote device lab.

No signing, network access, uploading, device installation, or store submission.
Pass the SHA-256 produced by the independently checked device-target CI run.
"""
import argparse
import hashlib
from pathlib import Path, PurePosixPath
import plistlib
import posixpath
import re
import shutil
import stat
import struct
import tarfile
import zipfile

STAGING_ID="com.undefinedathletics.coaching.staging"
STAGING_ORIGIN=b"https://undef-ned-athletics-online-coaching-staging.up.railway.app"
SUFFIX="-UNSIGNED-LAB-ONLY.ipa"

def sha256(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream,"sha256").hexdigest()

def verify_macho(data):
    if len(data)<32 or data[:4]!=b"\xcf\xfa\xed\xfe":
        raise ValueError("expected thin little-endian 64-bit Mach-O")
    _,cpu,_,kind,ncmds,size,_,_=struct.unpack_from("<8I",data)
    if cpu!=0x100000c or kind!=2 or ncmds>10000 or 32+size>len(data):
        raise ValueError("expected arm64 iPhoneOS executable")
    off=32;platforms=[]
    for _ in range(ncmds):
        if off+8>32+size:raise ValueError("invalid Mach-O commands")
        cmd,sz=struct.unpack_from("<II",data,off)
        if sz<8 or off+sz>32+size:raise ValueError("invalid Mach-O command size")
        if cmd==0x32:
            if sz<24:raise ValueError("invalid LC_BUILD_VERSION")
            platforms.append(struct.unpack_from("<I",data,off+8)[0])
        off+=sz
    if off!=32+size or platforms!=[2]:
        raise ValueError("Mach-O platform is not iPhoneOS (simulator rejected)")

def package(archive, expected, output):
    if not re.fullmatch(r"[0-9a-f]{64}",expected) or sha256(archive)!=expected:
        raise ValueError("archive digest does not match approved CI evidence")
    if not output.name.endswith(SUFFIX) or output.exists():
        raise ValueError("new output filename must end in "+SUFFIX)
    with tarfile.open(archive,"r:gz") as src:
        members={}
        for member in src:
            name=member.name
            if name.startswith("./"):name=name[2:]
            if name in ("","."):continue
            if name.startswith("/") or ".." in PurePosixPath(name).parts:
                raise ValueError("unsafe archive member")
            # macOS tar may include AppleDouble metadata; do not place it in Payload.
            if any(p.startswith("._") for p in PurePosixPath(name).parts):continue
            name=str(PurePosixPath(name))
            if name in members:raise ValueError("duplicate archive member")
            if not (member.isfile() or member.isdir() or member.issym()):
                raise ValueError("unsupported archive member type")
            members[name]=member
        roots={n.split("/")[0] for n in members}
        if len(roots)!=1:raise ValueError("one .app bundle required")
        root=next(iter(roots))
        if not root.endswith(".app"):raise ValueError("one .app bundle required")
        for name,member in members.items():
            if member.issym():
                target=member.linkname
                resolved=posixpath.normpath(posixpath.join(posixpath.dirname(name),target))
                if target.startswith("/") or not (resolved==root or resolved.startswith(root+"/")):
                    raise ValueError("symlink escapes app bundle")
            # Prevent files nested beneath archive symlinks.
            for parent in PurePosixPath(name).parents:
                if str(parent) in members and members[str(parent)].issym():
                    raise ValueError("archive member nested beneath symlink")
        def read(rel):
            n=root+"/"+rel
            if n not in members or not members[n].isfile():raise ValueError("missing "+rel)
            with src.extractfile(members[n]) as f:return f.read()
        info=plistlib.loads(read("Info.plist"))
        if info.get("CFBundleIdentifier")!=STAGING_ID or info.get("CFBundleSupportedPlatforms")!=["iPhoneOS"]:
            raise ValueError("not the staging device app")
        executable=info.get("CFBundleExecutable","")
        if not re.fullmatch(r"[A-Za-z0-9_. -]+",executable) or executable in (".",".."):
            raise ValueError("invalid executable name")
        binary=read(executable);verify_macho(binary)
        if b"UndefinedVoiceModule" not in binary:raise ValueError("native voice module missing")
        if STAGING_ORIGIN not in read("main.jsbundle"):raise ValueError("staging endpoint missing")
        if not all(info.get(k) for k in ("NSMicrophoneUsageDescription","NSSpeechRecognitionUsageDescription","NSCameraUsageDescription","NSPhotoLibraryUsageDescription")):
            raise ValueError("required permission descriptions missing")
        privacy=plistlib.loads(read("PrivacyInfo.xcprivacy"))
        if privacy.get("NSPrivacyTracking") is not False:raise ValueError("unexpected privacy tracking")
        if root+"/embedded.mobileprovision" in members:raise ValueError("unexpected provisioning profile")
        created=False
        try:
            with output.open("xb") as file:
                created=True
                with zipfile.ZipFile(file,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as dest:
                    for name,member in sorted(members.items()):
                        zi=zipfile.ZipInfo("Payload/"+name+("/" if member.isdir() else ""))
                        zi.create_system=3;zi.compress_type=zipfile.ZIP_DEFLATED
                        mode=(stat.S_IFDIR if member.isdir() else stat.S_IFLNK if member.issym() else stat.S_IFREG) | (member.mode&0o777)
                        zi.external_attr=(mode<<16)|(0x10 if member.isdir() else 0)
                        if member.isdir():dest.writestr(zi,b"")
                        elif member.issym():dest.writestr(zi,member.linkname.encode())
                        else:
                            zi.file_size=member.size
                            with src.extractfile(member) as f,dest.open(zi,"w") as out:
                                shutil.copyfileobj(f,out)
            with zipfile.ZipFile(output) as z:
                if z.testzip() is not None:raise ValueError("IPA integrity failure")
        except Exception:
            if created:output.unlink(missing_ok=True)
            raise
    return sha256(output)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive",type=Path)
    parser.add_argument("--sha256",required=True)
    parser.add_argument("--output",required=True,type=Path)
    args=parser.parse_args()
    try:digest=package(args.archive,args.sha256,args.output)
    except (OSError,ValueError,tarfile.TarError,zipfile.BadZipFile,plistlib.InvalidFileException) as exc:
        parser.exit(1,"BLOCKED: "+str(exc)+"\n")
    print("PASS staging iPhoneOS ARM64 archive converted to lab-only IPA")
    print(digest,args.output.name)
    print("Unsigned: not installable on personal iPhone, not a store package. No upload was performed.")
if __name__=="__main__":main()
