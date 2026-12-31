"""Linux'ta yalnız test için ayrılmış D-Bus ve sanal ekranda AT-SPI denetimi."""
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic, sleep


def read_grid():
    import pyatspi as at

    def find(node):
        if node.getRoleName() == 'table' and node.name == 'Simge çizimi':
            return node
        for child in node:
            if child is not None:
                grid = find(child)
                if grid is not None:
                    return grid
        return None

    deadline = monotonic() + 8
    while monotonic() < deadline:
        grid = find(at.Registry.getDesktop(0))
        if grid is not None and grid.childCount == 8:
            assert all(row.childCount == 8 for row in grid)
            selected = grid[1][1][0]
            assert selected.name == '2. satır 2. sütun'
            assert selected.getRoleName() == 'toggle button'
            state = selected.getState()
            if state.contains(at.STATE_FOCUSED) and state.contains(at.STATE_PRESSED):
                assert not grid[0][0][0].getState().contains(at.STATE_PRESSED)
                print('AT-SPI üzerinden 8 × 8 çizim, hücre adı, odak ve seçili durum doğrulandı.')
                return
        sleep(.1)
    raise AssertionError('Çizim alanı veya seçili hücre durumu okunamadı.')


def read_languages():
    import pyatspi as at

    expected = {'Bonjour': ('fr', 'lr'), 'مرحبا': ('ar', 'rl'), 'Visit us': ('en', 'lr')}

    def inspect(node):
        name = (node.name or '').strip()
        if name in expected and node.getRoleName() in ('heading', 'static', 'link'):
            language, direction = expected[name]
            attrs, _, _ = node.queryText().getAttributeRun(0, True)
            if 'language:' + language in attrs and 'direction:' + direction in attrs:
                expected.pop(name)
        for child in node:
            if child is not None and expected:
                inspect(child)

    deadline = monotonic() + 8
    while expected and monotonic() < deadline:
        inspect(at.Registry.getDesktop(0))
        if expected:
            sleep(.1)
    assert not expected, expected
    print('Kapak dilleri ve iki yazı yönü AT-SPI üzerinden doğrulandı.')


def draw():
    from playwright.sync_api import sync_playwright
    from runtime import engine, site_root

    with sync_playwright() as pw, site_root(http=True) as origin:
        driver, options = engine(pw)
        browser = driver.launch(**options, headless=False, args=['--force-renderer-accessibility'])
        try:
            page = browser.new_page()
            page.goto(origin + 'FormaStudio.html')
            page.get_by_role('button', name='Logo ve favicon tasarla').click()
            picker = page.locator('#dialog').get_by_label('Simge', exact=True)
            picker.select_option(label='Çizim')
            picker.press('Tab')
            for key in ('ArrowRight', 'ArrowDown', 'Space'):
                page.keyboard.press(key)
            subprocess.run(['/usr/bin/python3', __file__, 'read'], check=True, timeout=20)
            page.keyboard.press('Escape')
            html = page.evaluate("""()=>{
                Object.assign(sheet(), {title:'Bonjour', description:'مرحبا', cta:'Visit us',
                    copyLanguages:{title:'fr',description:'ar',cta:'en'}});
                return render(current(),0,true,'off');
            }""")
            page.set_content(html)
            subprocess.run(['/usr/bin/python3', __file__, 'languages'], check=True, timeout=20)
        finally:
            browser.close()


if __name__ == '__main__':
    if sys.argv[1:] == ['read']:
        read_grid()
    elif sys.argv[1:] == ['languages']:
        read_languages()
    elif sys.argv[1:] == ['draw']:
        draw()
    else:
        with TemporaryDirectory() as folder:
            env = dict(os.environ, HOME=folder, FORMA_BROWSER='chromium', ACCESSIBILITY_ENABLED='1')
            for key in ('NO_AT_BRIDGE', 'AT_SPI_BUS_ADDRESS', 'XDG_CONFIG_HOME', 'XDG_CACHE_HOME'):
                env.pop(key, None)
            subprocess.run(['dbus-run-session', '--', 'xvfb-run', '-a', sys.executable,
                            str(Path(__file__).resolve()), 'draw'], env=env, check=True)
