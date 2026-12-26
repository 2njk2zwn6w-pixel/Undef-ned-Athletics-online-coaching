"""Read-only WebKit browser interaction QA against the fixed staging origin.
No real users, credentials, email delivery, database writes or production access.
Desktop WebKit emulation is not a physical iOS/WKWebView test.
"""
import json
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

ORIGIN = "https://undef-ned-athletics-online-coaching-staging.up.railway.app"
STAGING_HOST = urlparse(ORIGIN).hostname
OUT = Path(os.environ.get("UA_SMOKE_OUTPUT", "smoke-output"))
DEVICES = [
    ("compact-phone", 320, 568, True),
    ("iphone-small", 375, 667, True),
    ("iphone-large", 430, 932, True),
    ("tablet-portrait", 768, 1024, True),
    ("tablet-landscape", 1024, 768, True),
    ("desktop", 1440, 900, False),
]

def check_url(page, path):
    parsed = urlparse(page.url)
    assert parsed.scheme == "https" and parsed.hostname == STAGING_HOST and parsed.path == path, "Unexpected navigation"
def viewport_check(page):
    assert page.evaluate("document.documentElement.scrollWidth - innerWidth") <= 3, "Horizontal overflow"
def goto(page, path):
    response = page.goto(ORIGIN + path, wait_until="domcontentloaded", timeout=45000)
    assert response and response.status == 200, f"HTTP failure: {path}"
    check_url(page, path)
def main():
    OUT.mkdir(parents=True, exist_ok=True)
    results = []
    with sync_playwright() as pw:
        browser = pw.webkit.launch()
        for label, width, height, mobile in DEVICES:
            context = browser.new_context(viewport={"width":width,"height":height},
                is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1,
                service_workers="block")
            blocked = []
            def guard(route):
                req = route.request
                u = urlparse(req.url)
                # No writes and no top-level navigation to any other host.
                if req.method not in ("GET","HEAD","OPTIONS") or (req.is_navigation_request() and u.hostname != STAGING_HOST):
                    blocked.append((req.method, u.hostname, u.path))
                    route.abort()
                else:
                    route.continue_()
            context.route("**/*", guard)
            page = context.new_page()
            page.set_default_timeout(20000)
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)[:200]))
            def mark(name):
                viewport_check(page)
                assert not errors, f"JS errors at {name}: {errors}"
                assert not blocked, f"Unexpected blocked request: {blocked}"
                results.append({"device":label,"check":name,"status":"pass"})
                print("PASS",label,name,flush=True)
            try:
                goto(page, "/login")
                expect(page.get_by_role("heading", name="Sınırlarını aşmaya devam.")).to_be_visible()
                expect(page.locator("#auth-email")).to_have_attribute("type","email")
                password = page.locator("#auth-password")
                expect(password).to_have_attribute("type","password")
                page.get_by_role("button", name="Şifreyi göster").click()
                expect(password).to_have_attribute("type","text")
                page.get_by_role("button", name="Şifreyi gizle").click()
                expect(password).to_have_attribute("type","password")
                assert not page.locator("form").evaluate("(form) => form.checkValidity()"), "Empty login form should be invalid"
                mark("login-password-toggle")
                page.screenshot(path=str(OUT/f"{label}-login.png"),full_page=True)

                page.get_by_role("link",name="Koç",exact=True).click()
                expect(page.get_by_role("heading",name="Liderliğe devam et.")).to_be_visible()
                check_url(page,"/login")
                mark("coach-role-navigation")
                page.get_by_role("link",name="Kayıt Ol",exact=True).click()
                expect(page.get_by_role("heading",name="Gücüne güç kat.")).to_be_visible()
                expect(password).to_have_attribute("minlength","12")
                expect(password).to_have_attribute("autocomplete","new-password")
                assert not page.locator("form").evaluate("(form) => form.checkValidity()")
                mark("signup-mode")
                page.get_by_role("link",name="Sporcu",exact=True).click()
                expect(page.get_by_role("heading",name="Sınırlarını aşmaya devam.")).to_be_visible()
                expect(password).to_have_attribute("autocomplete","current-password")
                mark("athlete-role-navigation")
                page.get_by_role("link",name="Şifremi unuttum").click()
                expect(page.get_by_role("heading",name="Şifreni sıfırla.")).to_be_visible()
                check_url(page,"/forgot-password")
                assert not page.locator("form").evaluate("(form) => form.checkValidity()")
                mark("password-recovery-link")
                page.get_by_role("link",name="Giriş ekranına dön",exact=False).click()
                expect(page.locator("#auth-email")).to_be_visible()
                check_url(page,"/login")
                mark("recovery-return")
                goto(page,"/reset-password")
                expect(page.get_by_text("Bağlantı geçersiz veya süresi dolmuş.",exact=False)).to_be_visible()
                mark("invalid-reset-link")
                goto(page,"/privacy")
                expect(page.get_by_role("heading",name="Gizlilik ve kişisel veriler")).to_be_visible()
                mark("privacy")
                page.get_by_role("link",name="Hesap silme talebi").click()
                expect(page.get_by_role("heading",name="Hesap silme talebi")).to_be_visible()
                check_url(page,"/account-deletion")
                mark("account-deletion-link")
                page.screenshot(path=str(OUT/f"{label}-deletion.png"),full_page=True)
                page.get_by_role("link",name="Test hesabınla giriş yap").click()
                expect(page.locator("#auth-email")).to_be_visible()
                check_url(page,"/login")
                assert "next=%2Faccount-deletion" in page.url or "next=/account-deletion" in page.url
                mark("deletion-login-redirect")
            except Exception:
                page.screenshot(path=str(OUT/f"{label}-failure.png"),full_page=True,timeout=10000)
                raise
            finally:
                (OUT/"results.json").write_text(json.dumps(results,ensure_ascii=False,indent=2))
                context.close()
        browser.close()
    assert len(results) == len(DEVICES)*10
    print(f"PASS {len(results)} WebKit interaction checks; no credential input or form submission")
if __name__ == "__main__":
    main()
