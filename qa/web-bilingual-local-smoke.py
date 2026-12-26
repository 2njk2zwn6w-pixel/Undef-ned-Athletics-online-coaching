"""Local-only bilingual public page smoke. No real credentials or writes."""
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlparse

BASE="http://127.0.0.1:3000"
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    ctx=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    def guard(route):
        req=route.request
        if urlparse(req.url).netloc=="127.0.0.1:3000" and req.method in ("GET","HEAD","OPTIONS"):
            route.continue_()
        else:route.abort()
    ctx.route("**/*",guard)
    page=ctx.new_page()
    page.set_default_timeout(45000)
    def check(path,title):
        response=page.goto(BASE+path,wait_until="domcontentloaded",timeout=90000)
        assert response and response.status==200, (path,response.status if response else None)
        expect(page.get_by_role("heading",name=title,exact=True)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth - innerWidth")<=3
        print("PASS",path,title,flush=True)
    check("/login","Sınırlarını aşmaya devam.")
    page.get_by_role("button",name="English",exact=True).click()
    expect(page.get_by_role("heading",name="Keep pushing your limits.")).to_be_visible()
    page.get_by_role("button",name="Show password").click()
    expect(page.locator("#auth-password")).to_have_attribute("type","text")
    page.get_by_role("button",name="Hide password").click()
    expect(page.locator("#auth-password")).to_have_attribute("type","password")
    page.get_by_role("link",name="Coach",exact=True).click()
    expect(page.get_by_role("heading",name="Keep leading.")).to_be_visible()
    page.get_by_role("link",name="Sign up",exact=True).click()
    expect(page.get_by_role("heading",name="Build your strength.")).to_be_visible()
    check("/forgot-password","Reset your password.")
    check("/reset-password","Set your new password.")
    expect(page.get_by_text("The link is invalid or expired. Request a new one.")).to_be_visible()
    check("/privacy","Privacy and personal data")
    check("/account-deletion","Account deletion request")
    expect(page.get_by_role("link",name="Sign in with your test account")).to_be_visible()
    check("/login","Keep pushing your limits.")
    page.get_by_role("button",name="Türkçe",exact=True).click()
    expect(page.get_by_role("heading",name="Sınırlarını aşmaya devam.")).to_be_visible()
    page.reload(wait_until="domcontentloaded")
    expect(page.get_by_role("heading",name="Sınırlarını aşmaya devam.")).to_be_visible()
    print("PASS language choice persisted, localized auth/navigation controls; no real data",flush=True)
    browser.close()
