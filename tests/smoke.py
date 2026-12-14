"""Optional UI regression test. Run python tests/smoke.py with Playwright and Chromium."""
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with TemporaryDirectory() as temp, sync_playwright() as pw:
    Path(temp, 'architecture_lab').symlink_to(Path('docs').resolve(), target_is_directory=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), lambda *a: Handler(*a, directory=temp))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/architecture_lab/'
    browser = pw.chromium.launch()
    for width in [320, 390, 768, 1280]:
        page = browser.new_page(viewport={'width': width, 'height': 850})
        page.set_default_timeout(3000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))

        def fits():
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
            assert not errors, errors

        page.goto(url+'#dcn-v2/learn')
        page.click('text=Stacked')
        assert page.locator('.network .join').count() == 0
        page.click('.input')
        assert 'embeddings' in page.inner_text('.note')
        page.click('text=Parallel')
        page.click('.join')
        fits()
        page.check('#done')
        page.click('#next')
        page.locator('[name=spice]').press('Home')
        assert page.inner_text('[data-ranking]').startswith('1. Rice')
        page.click('text=Reset inputs')
        assert page.inner_text('[data-ranking]').startswith('1. Chili')
        fits()
        page.click('#next')
        page.click('text=Start timer')
        page.click('text=Pause')
        page.click('text=Reveal self-check')
        page.locator('.practice input').first.check()
        page.click('text=Copy AI interviewer')
        page.wait_for_selector('.practice__status:not(:empty)')
        if not page.locator("textarea").is_visible():
            page.click("text=Copy prompt manually")
        assert 'DCNv2' in page.input_value('textarea')
        fits()
        page.goto(url)
        page.reload()
        page.click('text=Reveal self-check')
        assert page.locator('.practice input').first.is_checked()
        assert '1 of 3' in page.inner_text('#progress')
        page.close()
        print('Passed at', width)
    browser.close()
    server.shutdown()
