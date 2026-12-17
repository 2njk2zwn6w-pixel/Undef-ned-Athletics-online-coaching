#!/usr/bin/env python3
"""Validate a full UA photo-style release, never publish a partial batch.

Audit is read-only by default. --prepare stages a complete validated release in
the checked-out application only. It never uploads, deploys or modifies a database.
The review file must contain a human-approved SHA-256, formChecked and styleChecked
for each exercise; an old V26 motion-reference MP4 is not an approved asset.
"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "lib/coaching"
VERSION = "ua-photo-v29"
PREFIX = f"/exercises/animations/{VERSION}/"
CATALOG = LIB / "ua-animation-catalog.json"
RELEASE = LIB / "ua-animation-release.json"

def probe(path):
    p = subprocess.run(["ffprobe","-v","error","-select_streams","v:0","-show_entries",
         "stream=codec_name,width,height,pix_fmt,avg_frame_rate:format=duration","-of","json",str(path)],
         capture_output=True,text=True,check=True,timeout=20)
    data = json.loads(p.stdout); stream = data["streams"][0]
    width, height = stream["width"], stream["height"]
    duration = float(data["format"]["duration"])
    fr = stream["avg_frame_rate"].split("/")
    fps = int(fr[0])/int(fr[1])
    if width != 886 or height != 886 or stream["codec_name"] != "h264" or stream["pix_fmt"] != "yuv420p" or not 3 <= duration <= 10 or fps < 24:
        raise ValueError("expected 886x886 H.264 yuv420p, >=24 fps, 3–10 s")
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(path),"-map","0:v:0","-f","null","-"],check=True,timeout=60,capture_output=True)
    return width,height,duration

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("videos",type=Path)
    parser.add_argument("review",type=Path,help="JSON map by EX ID, with SHA-256, styleChecked: true and formChecked: true only after actual review")
    parser.add_argument("--prepare",action="store_true")
    args=parser.parse_args()
    catalog=json.loads(CATALOG.read_text())
    review=json.loads(args.review.read_text())
    if not isinstance(review,dict):raise ValueError("review must be a JSON object keyed by EX ID")
    ids=[row["id"] for row in catalog]
    if len(ids)!=512 or len(set(ids))!=512 or set(ids)!={f"EX-{i:04d}" for i in range(1,513)}:
        raise ValueError("catalog does not contain exact 512 expected exercise IDs")
    assets=[]; failures=[]; seen=set()
    for i in ids:
        path=args.videos / f"{i}.mp4"
        if not path.is_file():
            failures.append({"id":i,"reason":"missing video"});continue
        digest=hashlib.sha256(path.read_bytes()).hexdigest()
        check=review.get(i,{})
        if not isinstance(check,dict) or check.get("sha256")!=digest or check.get("styleChecked") is not True or check.get("formChecked") is not True:
            failures.append({"id":i,"reason":"review missing, failed, or stale"});continue
        if digest in seen:
            failures.append({"id":i,"reason":"duplicate video bytes"});continue
        try:width,height,duration=probe(path)
        except (subprocess.SubprocessError,ValueError,KeyError,IndexError,ZeroDivisionError) as err:
            failures.append({"id":i,"reason":str(err)});continue
        seen.add(digest)
        assets.append({"id":i,"src":PREFIX+i+".mp4","poster":PREFIX+i+".webp",
            "sha256":digest,"width":width,"height":height,"duration":duration,"formChecked":True,"styleChecked":True})
    print(json.dumps({"total":512,"verified":len(assets),"blocked":len(failures),"failures":failures},ensure_ascii=False,indent=2))
    if not args.prepare:return 0
    if failures or len(assets)!=512:
        print("Release not prepared: all 512 approved and decodable videos required.",file=sys.stderr);return 2
    target=ROOT/"public"/"exercises"/"animations"/VERSION
    if target.exists():
        print("Release folder exists; refusing to overwrite. Use a clean checkout/new release version.",file=sys.stderr);return 2
    target.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent,prefix=".ua-stage-") as tmp:
        out=Path(tmp)/"assets";out.mkdir()
        for a in assets:
            i=a["id"];source=args.videos/(i+".mp4");dest=out/(i+".mp4")
            shutil.copyfile(source,dest)
            if hashlib.sha256(dest.read_bytes()).hexdigest()!=a["sha256"]:
                raise ValueError(f"{i} changed during copy")
            subprocess.run(["ffmpeg","-v","error","-y","-i",str(dest),"-frames:v","1","-c:v","libwebp","-quality","85",str(out/(i+".webp"))],check=True,timeout=30,capture_output=True)
        manifest={"version":VERSION,"complete":True,"assets":assets}
        manifest_tmp=LIB/".ua-animation-release.tmp"
        manifest_tmp.write_text(json.dumps(manifest,indent=2)+"\n")
        # asset folder is moved first: app can never load the manifest ahead of its files.
        os.replace(out,target)
        os.replace(manifest_tmp,RELEASE)
    return 0
if __name__=="__main__":sys.exit(main())
