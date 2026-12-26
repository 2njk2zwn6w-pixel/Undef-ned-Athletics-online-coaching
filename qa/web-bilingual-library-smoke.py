"""Disposable library test: no real account or backend access."""
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlparse
import re

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    ctx=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    ctx.route("**/*",lambda route: route.continue_() if urlparse(route.request.url).netloc=="127.0.0.1:3000" and route.request.method in ("GET","HEAD","OPTIONS") else route.abort())
    page=ctx.new_page()
    page.set_default_timeout(45000)
    response=page.goto("http://127.0.0.1:3000/qa-bilingual-library",wait_until="domcontentloaded",timeout=90000)
    assert response and response.status==200
    expect(page.get_by_role("button",name=re.compile("^Tümü.*680"))).to_be_visible()
    page.get_by_role("button",name="English",exact=True).click()
    expect(page.get_by_role("button",name=re.compile("^All.*680"))).to_be_visible()
    search=page.get_by_role("searchbox",name="Search exercises")
    expect(search).to_be_visible()
    search.fill("squat")
    favorite=page.get_by_role("button",name=re.compile(" add to favorites$")).first
    expect(favorite).to_be_visible()
    name=favorite.get_attribute("aria-label").removesuffix(" add to favorites")
    favorite.click()
    expect(page.get_by_role("button",name=name+" remove from favorites",exact=True)).to_have_attribute("aria-pressed","true")
    page.get_by_role("button",name=re.compile("^Favorites")).click()
    expect(page.get_by_role("button",name=name+" remove from favorites",exact=True)).to_be_visible()
    page.get_by_role("button",name="Türkçe",exact=True).click()
    expect(page.get_by_role("searchbox",name="Hareket ara")).to_have_value("squat")
    expect(page.get_by_role("button",name=name+" favorilerden çıkar",exact=True)).to_have_attribute("aria-pressed","true")
    page.get_by_role("button",name="English",exact=True).click()
    page.get_by_role("button",name=re.compile("^Filters")).click()
    expect(page.get_by_role("combobox")).to_be_visible()
    expect(page.get_by_role("combobox").locator('option[value="Dambıl"]')).to_have_text("Dumbbell")
    assert page.evaluate("document.documentElement.scrollWidth - innerWidth")<=3
    print("PASS 680 original catalog entries; bilingual filters, search, favorites and mobile layout",flush=True)
    browser.close()
