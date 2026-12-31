"""Normal kartların düzenini değiştirmeden sürükle, geri al ve kaydet."""
from playwright.sync_api import sync_playwright,expect
from runtime import engine,site_root

with sync_playwright() as pw,site_root() as origin:
    driver,opts=engine(pw)
    browser=driver.launch(**opts)
    page=browser.new_page(viewport={"width":1440,"height":940})
    page.set_default_timeout(8000)
    page.goto(origin+"FormaStudio.html")
    frame=page.frame_locator("#preview")
    page.get_by_role("button",name="Kartları sürükleyerek sırala").click()
    cards=frame.locator(".rows>[data-row]")
    grip=frame.locator("[data-grid-grip=order]")
    expect(grip).to_be_visible()
    titles=cards.locator("h3").all_text_contents()
    assert len(titles)==3,titles
    def drag(cancel=False):
        grip.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        start=grip.bounding_box()
        dest=cards.nth(1).bounding_box()
        page.mouse.move(start["x"]+10,start["y"]+10)
        page.mouse.down()
        page.mouse.move(dest["x"]+40,dest["y"]+44,steps=10)
        expect(cards.nth(1)).to_have_attribute("data-order-target","")
        if cancel:
            page.keyboard.press("Escape")
        page.mouse.up()
    drag(True)
    expect(cards.locator("h3")).to_have_text(titles)
    drag()
    after=[titles[1],titles[0],titles[2]]
    expect(cards.locator("h3")).to_have_text(after)
    page.get_by_role("button",name="Geri al",exact=True).click()
    expect(cards.locator("h3")).to_have_text(titles)
    drag()
    page.wait_for_function("!dirty && !saving")
    page.reload()
    expect(cards.locator("h3")).to_have_text(after)
    html=page.evaluate("render(current())")
    assert "data-grid-grip" not in html and "data-order-target" not in html
    out=browser.new_page()
    out.set_content(html)
    expect(out.locator(".rows>[data-row] h3")).to_have_text(after)
    browser.close()
