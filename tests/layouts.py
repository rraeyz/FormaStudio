"""Render three reproducible alternatives per sector in standalone Chromium."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

Path("test-output").mkdir(exist_ok=True)
widths=[320,360,390,412,768,1024,1366,1440,1920]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"))
    studio=browser.new_page()
    studio.goto(Path("FormaStudio.html").resolve().as_uri())
    site=browser.new_page(reduced_motion="reduce")
    errors=[]
    site.on("pageerror",lambda e: errors.append(str(e)))
    count=0
    for sector in range(studio.evaluate("briefs.length")):
        for i,html in enumerate(studio.evaluate("""sector=>seededDirections(
          generate({sector,density:'modern',multi:false}), '42').map(p=>render(p,0,true))""",sector)):
            site.goto("about:blank")
            site.set_content(html)
            for w in widths:
                site.set_viewport_size({"width":w,"height":920})
                count+=1
                if site.evaluate("document.documentElement.scrollWidth>innerWidth+1"):
                    errors.append((sector,i,w))
            if sector in [15,16,22] and i==0:
                site.screenshot(path=f"test-output/sector-{sector}.png")
    browser.close()
    print(count,"layout checks",len(errors),"errors")
    assert not errors,errors
