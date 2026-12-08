#!/usr/bin/env python3
"""Import verified product photographs from the sponsor's public catalog.

Source note: these images are fetched from the official website, NOT byte-identical
copies of the 25 files uploaded in the conversation. Never overwrite manually
uploaded images. Only import a product when its listing name matches.
"""
from __future__ import annotations
import hashlib
import io
import json
import re
import unicodedata
from pathlib import Path
from urllib.parse import urljoin, urlparse
from bs4 import BeautifulSoup
from PIL import Image, ImageOps
import requests

ROOT = "https://drsupplement.com.tr"
DEST = Path("public/supplements")
SEARCH_TERMS = {
    "whey-protein": ["WHEY PROTEIN", "GOLDEN WHEY 900 GR"],
    "creatine": ["CREATINE 300 GRAM", "GOLDEN CREATINE"],
    "pre-workout": ["PRE-DR 300 GRAM", "GOLDEN PREWORKOUT 300"],
    "rice-cream": ["PIRINC UNU 700 GR", "RICE MEAL 700"],
    "isolate-whey": ["ISOLATE WHEY 300"],
    "vegan-protein": ["VEGAN PROTEIN 900"],
    "bcaa": ["BCAA 4:1:1", "GOLDEN BCAA 300"],
    "glutamine": ["GLUTAMIN 300", "GOLDEN GLUTAMIN 300"],
    "electrobalance-eaa": ["ELECTROBALANCE EAA"],
    "citrulline": ["CITRULLINE 150"],
    "l-carnitine": ["L-CARNITINE 1000"],
    "glycerol": ["GLYCEROL 30"],
    "rebound-post-workout": ["REBOUND POST-WORKOUT"],
    "suppmeal-ogun-tozu": ["SUPPMEAL OGUN TOZU"],
    "mass-hack-carboeffect": ["MASS HACK CARBOEFFECT"],
    "sporcu-kahvesi": ["SPORCU KAHVESI 250"],
    "arginine": ["ARGININE 300"],
    "alkalizer": ["ALKALIZER 300"],
    "glow-up": ["GLOW UP KOLAJEN"],
    "herbina-d3k2": ["HERBINA D3K2"],
    "herbina-multivitamin": ["HERBINA MULTIVITAMIN MINERAL"],
    "herbina-milk-thistle": ["HERBINA MILK THISTLE"],
    "whey-creatine-paketi": ["WHEY + 300 GR CREATINE PAKETI", "WHEY-CREATINE PAKETI"],
    "whey-rice-paketi": ["WHEY RICE PAKETI"],
}
PAGES = [ROOT + "/tum-urunler?page=" + str(i) for i in range(1, 7)] + [ROOT + "/dr-supplement-urunleri"]
session = requests.Session()
session.headers.update({"User-Agent": "Mozilla/5.0 (compatible; UA-SponsorCatalog/1.0)", "Accept": "text/html,application/xhtml+xml"})
def norm(s):
    s = s.upper().translate(str.maketrans("ÇĞİÖŞÜÂÎÛ", "CGIOSUAIU"))
    return re.sub(r"[^A-Z0-9]+"," ", unicodedata.normalize("NFKD",s)).strip()

def approved(url):
    parsed = urlparse(url)
    return parsed.scheme == "https" and parsed.hostname in ("drsupplement.com.tr","www.drsupplement.com.tr","cdn.myikas.com")
def find_catalog():
    catalog={}
    for page in PAGES:
        try:
            r=session.get(page,timeout=22)
            r.raise_for_status()
            soup=BeautifulSoup(r.text, "html.parser")
            for a in soup.select("a[href]"):
                label=norm(a.get_text(" ",strip=True))
                href=urljoin(ROOT,a.get("href",""))
                if 9 <= len(label) <= 125 and approved(href) and urlparse(href).hostname in ("drsupplement.com.tr","www.drsupplement.com.tr"):
                    catalog.setdefault(label,href)
            print(f"Catalog {page}: {len(catalog)} entries",flush=True)
        except Exception as exc:
            print(f"Catalog failed {page}: {exc}",flush=True)
    return catalog

def product_picture(url):
    resp=session.get(url,timeout=26)
    resp.raise_for_status()
    soup=BeautifulSoup(resp.text, "html.parser")
    meta = soup.find("meta",attrs={"property":"og:image"}) or soup.find("meta",attrs={"name":"twitter:image"})
    image_url=urljoin(ROOT,meta.get("content","")) if meta else None
    if not image_url or not approved(image_url):
        raise ValueError("No approved product og:image")
    result=session.get(image_url,timeout=35)
    result.raise_for_status()
    raw=Image.open(io.BytesIO(result.content))
    raw.load()
    if raw.width < 200 or raw.height < 200:
        raise ValueError(f"Product photo too small {raw.size}")
    src=ImageOps.exif_transpose(raw).convert("RGBA")
    # Contain full product in a square field: never crop the label or lid.
    src.thumbnail((720,720),Image.Resampling.LANCZOS)
    canvas=Image.new("RGB",(800,800),"white")
    if src.getextrema()[3][0] < 255:
        canvas.paste(src,((800-src.width)//2,(800-src.height)//2),src)
    else:
        canvas.paste(src.convert("RGB"),((800-src.width)//2,(800-src.height)//2))
    out=io.BytesIO()
    canvas.save(out,"WEBP",quality=91,method=5)
    return out.getvalue(),image_url

def main():
    DEST.mkdir(parents=True,exist_ok=True)
    catalog=find_catalog()
    if not catalog:
        raise SystemExit("Official catalog could not be read - refusing to import mismatched imagery")
    existing=[]
    imported=[]
    missing=[]
    for key,terms in SEARCH_TERMS.items():
        path=DEST/(key+".webp")
        if path.exists():
            existing.append(key)
            continue
        candidates=[]
        for label,url in catalog.items():
            for term in terms:
                if norm(term) in label:
                    candidates.append((len(label)-len(norm(term)),label,url))
                    break
        candidates.sort(key=lambda x:x[0])
        if not candidates:
            missing.append(key)
            continue
        url=candidates[0][2]
        try:
            picture,img_url=product_picture(url)
            path.write_bytes(picture)
            imported.append({"name":key,"page":url,"image_source":img_url,"sha256":hashlib.sha256(picture).hexdigest()})
            print(f"Imported {key}: {len(picture)} bytes from {url}",flush=True)
        except Exception as exc:
            print(f"SKIPPED {key} from {url}: {exc}",flush=True)
            missing.append(key)
    manifest=DEST/"official-import-manifest.json"
    manifest.write_text(json.dumps({"source":"Official sponsor catalog; not the user's original attachment bytes","imported":imported,"preexisting":existing,"unmatched":missing},ensure_ascii=False,indent=2),encoding="utf-8")
    print(f"Done: {len(imported)} imported, {len(existing)} preserved, {len(missing)} not matched",flush=True)
    if not imported and not existing:
        raise SystemExit("No sponsor photos imported; source catalog needs review")

if __name__=="__main__":
    main()
