"""Isolated module browser smoke, synthetic profile only, no external access."""
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlparse
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    ctx=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    ctx.route("**/*",lambda r:r.continue_() if urlparse(r.request.url).netloc=="127.0.0.1:3000" and r.request.method in ("GET","HEAD","OPTIONS") else r.abort())
    p=ctx.new_page()
    p.set_default_timeout(45000)
    response=p.goto("http://127.0.0.1:3000/qa-bilingual-modules",wait_until="domcontentloaded",timeout=90000)
    assert response and response.status==200
    for t in ["Ad soyad","Boy (cm)","Önce bir sporcu ekle","Mesajlar"]:
        expect(p.get_by_text(t,exact=True).first).to_be_visible()
    p.get_by_role("button",name="English",exact=True).click()
    for t in ["Full name","Height (cm)","Add an athlete first","Messages"]:
        expect(p.get_by_text(t,exact=True).first).to_be_visible()
    expect(p.locator("html")).to_have_attribute("lang","en")
    expect(p.locator('input[name="full_name"]')).to_have_value("Synthetic Athlete")
    p.get_by_role("button",name="Türkçe",exact=True).click()
    expect(p.get_by_text("Ad soyad",exact=True).first).to_be_visible()
    expect(p.locator("html")).to_have_attribute("lang","tr")
    print("PASS profile, plan studio and messages in both languages; synthetic data unchanged")
    browser.close()
