"""İlk iki sürümün preset ve fresh çıktılarından kayıt taşıma."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
from runtime import engine, site_root


with sync_playwright() as pw, site_root() as origin:
    driver, options = engine(pw)
    browser = driver.launch(**options)
    for version, commit in enumerate(("c941632", "1f3772b"), 1):
        fixtures = Path(__file__).parent / "fixtures" / (commit + ".json")
        projects = json.loads(fixtures.read_text(encoding="utf-8"))
        assert len(projects) == 8
        key = "formastudio.v" + str(version)
        raw = json.dumps(dict(active=4, projects=projects), ensure_ascii=False)
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("dialog", lambda dialog: (errors.append(dialog.message), dialog.dismiss()))
        page.goto(origin + "FormaStudio.html")
        page.wait_for_selector("#tabs button")
        page.evaluate("([key,raw])=>localStorage.setItem(key,raw)", [key, raw])
        page.reload()
        page.wait_for_selector("#tabs button")
        assert not errors, errors
        migrated = page.evaluate("state.projects")
        assert len(migrated) == 8 and page.evaluate("state.active") == 4
        for old, new in zip(projects, migrated):
            for field in ("sector", "brand", "contact", "layout", "color", "art"):
                assert old[field] == new[field], (commit, field)
            source = old if version == 1 else old["pages"][0]
            target = new["pages"][0]
            for field in ("title", "tag", "description", "cta", "alt", "image"):
                assert source[field] == target[field], (commit, field)
            rows = target["blocks"][1]["rows"]
            if version == 1:
                assert [line.split("|", 2) for line in old["items"].splitlines()] == [
                    [row["tag"], row["title"], row["body"]] for row in rows]
            else:
                for block, updated in zip(source["blocks"], target["blocks"], strict=True):
                    assert block["kind"] == updated["kind"] and block["title"] == updated["title"]
                    for row, saved in zip(block["rows"], updated["rows"], strict=True):
                        assert row.items() <= saved.items()
        page.evaluate("()=>{current().brand='Şişli Atölye';save()}")
        page.wait_for_function("!saving && !dirty && revision > 0")
        expected = page.evaluate("state.projects")
        assert page.evaluate("key=>localStorage.getItem(key)", key) == raw
        page.reload()
        page.wait_for_selector("#tabs button")
        assert page.evaluate("state.projects") == expected and not errors, errors
        page.close()
        print(commit, len(projects), "proje taşındı ve yeniden açıldı.")
    browser.close()
