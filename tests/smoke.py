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
        page = browser.new_page(color_scheme='dark', viewport={'width': width, 'height': 850})
        page.set_default_timeout(3000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))

        def fits():
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
            assert page.locator('footer').is_visible()
            assert page.get_attribute('footer a', 'href') == 'https://raghavbali.github.io/'
            assert 'using ❤️ OpenAI-Astra6.3' in page.inner_text('footer')
            assert not errors, errors

        def check_themes():
            for theme in ['dark', 'light']:
                assert page.get_attribute('html', 'data-theme') == theme
                fits()
                failures = page.evaluate("""() => {
                    function luminance(rgb) {
                        const [r,g,b] = rgb.match(/[0-9]+/g).map(n => n/255)
                            .map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
                        return .2126*r + .7152*g + .0722*b;
                    }
                    const failed = [];
                    for (const el of document.querySelectorAll('body *')) {
                        if (!el.getClientRects().length || ![...el.childNodes].some(
                            n => n.nodeType === 3 && n.textContent.trim())) continue;
                        let parent = el;
                        while (parent.parentElement && getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)')
                            parent = parent.parentElement;
                        const fg = luminance(getComputedStyle(el).color);
                        const bg = luminance(getComputedStyle(parent).backgroundColor);
                        if ((Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05) < 4.5)
                            failed.push(el.outerHTML.slice(0,100));
                    }
                    return failed;
                }""")
                assert not failures, (theme, failures)
                page.locator('#theme').press('Enter')

        page.goto(url+'#dcn-v2/learn')
        assert page.get_attribute('html', 'data-theme') == 'dark'
        page.click('#theme')
        page.reload()
        assert page.get_attribute('html', 'data-theme') == 'light'
        page.click('#theme')
        assert page.locator('#illustration svg').is_visible()
        assert 'spice' in page.inner_text('.deck')
        assert page.inner_text('.intro strong') == 'explicitly multiplies features'
        assert '1 / 5' in page.inner_text('.note')
        page.click('.note button')
        assert '2 / 5' in page.inner_text('.note')
        assert '1.68' in page.inner_text('.worked')
        page.click('.switch button:has-text("Stacked")')
        assert page.locator('.network .join').count() == 0
        # Jump without changing routes or resetting the interactive trace.
        assert page.locator('#contents').evaluate('(el) => el.open') == (width >= 1080)
        if width < 1080:
            page.locator('#contents summary').press('Enter')
        page.locator('#contents button').nth(2).press('Enter')
        assert 'Open one cross layer' in page.inner_text('h2:focus')
        page.wait_for_selector('#contents button:nth-child(3)[aria-current="location"]', state='attached')
        assert page.url.endswith('#dcn-v2/learn')
        assert page.locator('.network .join').count() == 0
        if width >= 1080:
            for index in [-1, -2]:
                section = page.locator('#contents button').nth(index)
                section.press('Enter')
                assert section.get_attribute('aria-current') == 'location'
        page.click('.input')
        assert 'embeddings' in page.inner_text('.note')
        page.click('.switch button:has-text("Parallel")')
        page.click('.join')
        check_themes()
        page.check('#done')
        page.click('#next')
        page.locator('#contents').wait_for(state='hidden')
        assert page.locator('#illustration svg').count() == 0
        page.locator('[name=spice]').press('Home')
        assert page.inner_text('[data-ranking]').startswith('1. Rice')
        page.click('text=Reset inputs')
        assert page.inner_text('[data-ranking]').startswith('1. Chili')
        check_themes()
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
        check_themes()
        page.click('#explore')
        page.wait_for_selector('.map')
        assert '1 of 3' in page.inner_text('.topic')
        lessons = page.locator('#library option').evaluate_all('(items) => items.map(item => item.value)')
        topics = page.locator('.map button:not(.planned)').evaluate_all(
            '(items) => items.map(item => item.dataset.topic)')
        tracks = page.locator('.map button').evaluate_all(
            '(items) => Object.fromEntries(items.map(b => [b.dataset.topic, b.parentElement.dataset.track]))')
        assert sorted(lessons) == sorted(topics)
        assert {'dcn', 'deepfm', 'dcn-v2', 'two-tower', 'transformer',
                'quantization', 'semantic-ids', 'tiger'} <= set(topics)
        check_themes()
        page.locator('.map button').first.press('Enter')
        assert '0 of 3' in page.inner_text('.topic')
        assert page.get_attribute('.topic a', 'href') == '#dcn'
        page.click('.topic button')
        page.click('.topic a')
        page.wait_for_selector('.practice')
        page.goto(url)
        page.reload()
        page.click('text=Reveal self-check')
        assert page.locator('.practice input').first.is_checked()
        assert '1 of 3' in page.inner_text('#progress')
        # Exercise every lesson from the graph, including separate saved progress.
        for slug in (topic for topic in topics if topic != 'dcn-v2'):
            page.click('#explore')
            page.click(f'button[data-track="{tracks[slug]}"]')
            page.click(f'[data-topic="{slug}"]')
            assert page.get_attribute('.topic a', 'href') == '#'+slug
            page.click('.topic a')
            page.wait_for_selector('.network')
            assert page.input_value('#library') == slug
            if slug == 'quantization':
                assert 'prototype 3' in page.get_attribute('#illustration svg', 'aria-label')
            assert '0 of 3' in page.inner_text('#progress')
            note = page.inner_text('.note')
            page.click('.note button')
            assert note != page.inner_text('.note')
            check_themes()
            page.check('#done')
            page.click('#next')
            slider = page.locator('#panel input[type=range]').first
            initial = slider.input_value()
            slider.press('Home')
            if slider.input_value() == initial:
                slider.press('End')
            assert slider.input_value() != initial
            page.click('text=Reset inputs')
            assert slider.input_value() == initial
            check_themes()
            page.click('#next')
            page.click('text=Reveal self-check')
            assert not page.locator('.practice input').first.is_checked()
            page.locator('.practice input').first.check()
            check_themes()
            page.click('#explore')
            page.wait_for_selector(f'[data-topic="{slug}"][aria-pressed=true]')
            assert '1 of 3' in page.inner_text('.topic')
            page.click('.topic a')
            page.wait_for_selector('.practice')
        page.select_option('#library', 'dcn-v2')
        page.wait_for_function("document.title.startsWith('DCNv2')")
        page.click('text=Reveal self-check')
        assert page.locator('.practice input').first.is_checked()
        page.close()
        print('Passed at', width)
    browser.close()
    # A new browser process with the same profile should resume without a hash.
    profile = Path(temp, 'profile')
    with pw.chromium.launch_persistent_context(profile) as context:
        page = context.new_page()
        page.goto(url)
        page.check('#done')
        page.click('#next')
        page.wait_for_selector('.toy')
    with pw.chromium.launch_persistent_context(profile) as context:
        page = context.new_page()
        page.goto(url)
        page.wait_for_selector('.toy')
        assert '1 of 3' in page.inner_text('#progress')
    server.shutdown()
