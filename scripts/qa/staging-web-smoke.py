"""Read-only browser smoke of the staging website, no account/credentials."""
import os, re, json, sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ORIGIN="https://undef-ned-athletics-online-coaching-staging.up.railway.app"
OUT=Path(os.environ.get("UA_SMOKE_OUTPUT","/tmp/ua-staging-web-smoke"));OUT.mkdir(parents=True,exist_ok=True)
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 UndefinedCoachingNative/1.0"
cases=[
 ("/login","login","Giriş|GİRİŞ|giriş"),
 ("/forgot-password","forgot","Şifreni sıfırla"),
 ("/reset-password","reset","Yeni şifreni belirle"),
 ("/privacy","privacy","Gizlilik"),
 ("/account-deletion","delete","Hesap silme talebi"),
]
def assert_same_origin(url):
    assert urlparse(url).scheme=="https" and urlparse(url).netloc==urlparse(ORIGIN).netloc,"Unexpected origin"
def main():
    results=[]
    with sync_playwright() as pw:
        args=["--no-sandbox","--disable-dev-shm-usage"]
        proxy=os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
        opts={"headless":True,"args":args}
        if os.environ.get("CHROMIUM_PATH"):opts["executable_path"]=os.environ["CHROMIUM_PATH"]
        if proxy:
            u=urlparse(proxy)
            opts["proxy"]={"server":f"{u.scheme}://{u.hostname}:{u.port}" if u.port else f"{u.scheme}://{u.hostname}"}
            if u.username: opts["proxy"]["username"]=u.username
            if u.password: opts["proxy"]["password"]=u.password
        browser=pw.chromium.launch(**opts)
        for width,height in [(375,812),(430,932),(1280,800)]:
            ctx=browser.new_context(viewport={"width":width,"height":height},user_agent=UA if width<500 else None,is_mobile=width<500,has_touch=width<500,device_scale_factor=2 if width<500 else 1)
            page=ctx.new_page()
            errors=[]; page.on("pageerror",lambda e:errors.append(str(e)[:180]))
            for path,name,heading in cases:
                errors.clear()
                response=page.goto(ORIGIN+path,wait_until="domcontentloaded",timeout=35000)
                assert response and response.status==200,(path,response.status if response else None)
                assert_same_origin(page.url)
                page.locator("body").wait_for(state="visible")
                assert re.search(heading,page.locator("body").inner_text(),re.I),(path,"missing visible text")
                if name=="reset":
                    page.get_by_text("Bağlantı geçersiz veya süresi dolmuş.",exact=False).wait_for(timeout=15000)
                page.wait_for_timeout(250)
                overflow=page.evaluate("Math.max(0,document.documentElement.scrollWidth-window.innerWidth)")
                assert overflow<=3,(path,width,"horizontal overflow",overflow)
                assert not errors,(path,width,"page JS error",errors)
                if name=="login":
                    assert page.locator('input[type=email]').count()==1
                    assert page.locator('input[type=password]').count()==1
                if name=="delete":
                    assert page.get_by_role("link",name="Test hesabınla giriş yap").count()==1
                page.screenshot(path=str(OUT/f"{width}-{name}.png"),full_page=True,timeout=15000)
                results.append({"viewport":width,"route":path,"status":200,"overflow_px":overflow})
                print("PASS",width,path,flush=True)
            # No token is sent. Invalid confirmation and callback should stay at staging.
            for route in ["/auth/confirm?type=invalid","/auth/callback"]:
                response=page.goto(ORIGIN+route,wait_until="domcontentloaded",timeout=35000)
                assert response and response.status==200
                assert_same_origin(page.url)
                assert urlparse(page.url).path=="/login"
                assert "confirmation=" in page.url
                results.append({"viewport":width,"route":route,"redirect":"staging login"})
                print("PASS",width,route,"safe redirect",flush=True)
            ctx.close()
        browser.close()
    (OUT/"results.json").write_text(json.dumps(results,ensure_ascii=False,indent=2))
    print("PASS",len(results),"staging browser checks; no login, signup or email sent")
if __name__=="__main__":main()
