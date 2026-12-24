"""Run with Playwright, Chromium and PyMuPDF to inspect the exported files."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from collections import Counter
import os
import re
from tempfile import TemporaryDirectory
from threading import Thread

import fitz
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with TemporaryDirectory() as temp, sync_playwright() as pw:
    root = Path(temp)
    (root / 'architecture_lab').symlink_to(Path('docs').resolve(), target_is_directory=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), lambda *args: Handler(*args, directory=root))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/architecture_lab/'
    browser = pw.chromium.launch()
    context = browser.new_context(viewport={'width': 320, 'height': 820})
    page = context.new_page()
    # A browser may still have the original unversioned exporter cached.
    for script in ('study.js', 'study-pack.js', 'offline-reader.js'):
        page.route('**/' + script, lambda route: route.fulfill(
            content_type='application/javascript', body='throw Error("stale exporter")'))
    page.goto(url)
    page.get_by_role('link', name='Offline & print').click()
    page.wait_for_selector("#topics input")
    ids = page.locator('#topics input').evaluate_all('(inputs)=>inputs.map(i=>i.value)')
    with page.expect_download() as downloaded:
        page.click('#offline')
    offline = root / 'travel.html'
    downloaded.value.save_as(offline)
    reader = context.new_page()
    context.set_offline(True)
    reader.goto(offline.as_uri())
    assert reader.locator('article').count() == len(ids)
    new_ids = {'llm-pretraining', 'llm-sft', 'llm-alignment', 'prompt-optimization', 'llm-evaluation'}
    assert new_ids <= set(ids)
    for slug in new_ids:
        assert reader.locator(f'#topic-{slug}').count() == 1
        assert reader.locator(f'#topic-{slug}-learn').inner_text().strip()
    assert 'Failure taxonomy for triage' in reader.inner_text('main')
    assert 'Work out uncertainty from pairs' in reader.inner_text('main')
    assert reader.locator('[id$="-practice"]').count() == 0
    assert reader.locator('main :is(details,script,input,button,[id$="-play"])').count() == 0
    assert reader.locator('script[src], link[rel="stylesheet"]').count() == 0
    assert reader.locator('script').count() == 1
    assert reader.locator('.offline-tools button').count() == 4
    # All controls run in the standalone file with no network or saved settings.
    reader.emulate_media(color_scheme='light')
    assert reader.locator('#offline-theme').inner_text() == 'Theme: Auto'
    light = reader.locator('.reader').evaluate('(e)=>getComputedStyle(e).backgroundColor')
    reader.emulate_media(color_scheme='dark')
    dark = reader.locator('.reader').evaluate('(e)=>getComputedStyle(e).backgroundColor')
    assert light == 'rgb(255, 255, 255)'
    assert dark == 'rgb(0, 0, 0)'
    def assert_oled():
        for selector in ('html', 'body', '.reader', '#offline-theme'):
            assert reader.locator(selector).evaluate('(e)=>getComputedStyle(e).backgroundColor') == dark
        for selector in ('.offline-tools', '.reader th'):
            assert reader.locator(selector).first.evaluate('(e)=>getComputedStyle(e).backgroundColor') == 'rgb(18, 18, 18)'
        assert reader.locator('.reader').evaluate('(e)=>getComputedStyle(e).color') == 'rgb(229, 229, 229)'
    assert_oled()
    reader.click('#offline-theme')
    assert reader.locator('#offline-theme').inner_text() == 'Theme: Light'
    assert reader.locator('.reader').evaluate('(e)=>getComputedStyle(e).backgroundColor') == light
    reader.click('#offline-theme')
    assert reader.locator('#offline-theme').inner_text() == 'Theme: Dark'
    reader.emulate_media(color_scheme='light')
    assert reader.locator('.reader').evaluate('(e)=>getComputedStyle(e).backgroundColor') == dark
    assert_oled()
    reader.click('#offline-theme')
    assert reader.locator('#offline-theme').inner_text() == 'Theme: Auto'
    assert reader.locator('.reader').evaluate('(e)=>getComputedStyle(e).backgroundColor') == light
    reader.click('#offline-theme')
    reader.click('#offline-theme')
    reader.click('#offline-layout')
    assert reader.locator('#offline-layout').inner_text() == 'Layout: Reading'
    assert 'Georgia' in reader.locator('.reader').evaluate('(e)=>getComputedStyle(e).fontFamily')
    assert reader.locator('#offline-theme').inner_text() == 'Theme: Dark'
    reader.click('#offline-text')
    assert reader.locator('#offline-text').inner_text() == 'Text: Large'
    reader.click('#offline-text')
    assert reader.locator('#offline-text').inner_text() == 'Text: Larger'
    assert reader.evaluate('document.documentElement.scrollWidth <= innerWidth')
    reader.click('#offline-toc')
    assert reader.locator('#offline-toc').get_attribute('aria-expanded') == 'false'
    assert not reader.locator('.pack-contents').is_visible()
    # Printing dark/reading/large text must still use the same compact layout
    # and include the full contents, with toolbar controls omitted.
    reader.emulate_media(media='print')
    assert not reader.locator('.offline-tools').is_visible()
    assert reader.locator('.pack-contents').is_visible()
    assert reader.locator('.pack-chapters').evaluate('(e)=>getComputedStyle(e).columnCount') == '2'
    assert reader.locator('.reader').evaluate('(e)=>getComputedStyle(e).backgroundColor') == light
    assert abs(reader.locator('.reader').evaluate('(e)=>parseFloat(getComputedStyle(e).fontSize)') - 40/3) < .02
    with fitz.open(stream=reader.pdf(format='A4', prefer_css_page_size=True), filetype='pdf') as offline_pdf:
        offline_words = ' '.join(p.get_text() for p in offline_pdf)
        assert 'Knowledge graph' in offline_words and 'Failure taxonomy for triage' in offline_words
        assert 'Theme: Dark' not in offline_words and 'Hide contents' not in offline_words
    reader.emulate_media(media='screen')
    reader.locator('a[href="#contents"]').first.click()
    assert reader.locator('.pack-contents').is_visible()
    reader.click('#offline-layout')
    reader.click('#offline-text')
    assert reader.locator('#offline-layout').inner_text() == 'Layout: Standard'
    assert reader.locator('#offline-text').inner_text() == 'Text: Normal'
    reader.reload()
    assert reader.locator('#offline-theme').inner_text() == 'Theme: Auto'
    assert reader.locator('#offline-layout').inner_text() == 'Layout: Standard'
    assert reader.locator('a[href^="#"]').evaluate_all(
        'links=>links.every(a=>document.getElementById(a.hash.slice(1)))')
    assert reader.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert reader.get_by_text('How do you control cost?', exact=True).is_visible()
    assert reader.get_by_text('Parallel', exact=True).count()
    assert reader.get_by_text('Stacked', exact=True).count()
    assert 'Explain it to a colleague' not in reader.inner_text('main')
    assert 'Sketch the two paths from memory' not in reader.inner_text('main')
    assert 'Sketch an experiment with a fixed candidate budget' not in reader.inner_text('main')
    assert 'LightGCN and CLIP can each index one vector per item' in reader.inner_text('main')
    context.set_offline(False)
    with page.expect_download() as downloaded:
        page.click('#markdown')
    full_md = downloaded.value.path().read_text()
    assert all(f'topic-{slug}-learn' in full_md for slug in new_ids)
    assert 'Failure taxonomy for triage' in full_md and 'Work out uncertainty from pairs' in full_md
    page.click('#none')
    assert page.locator('#print').is_disabled()
    page.check('input[value=dcn-v2]')
    page.check('input[value=recall]')
    with page.expect_download() as downloaded:
        page.click('#markdown')
    assert 'Sketch the two paths from memory' in downloaded.value.path().read_text()
    page.uncheck('input[value=recall]')
    page.check('input[value=followups]')
    with page.expect_download() as downloaded:
        page.click('#markdown')
    md = downloaded.value.path().read_text()
    assert md.count('<a id="topic-') == 3  # chapter + Learn + Practice
    assert 'How do you control cost?' in md and 'Playground ·' not in md
    assert '[DCNv2](<#topic-dcn-v2>)' in md and 'https://arxiv.org/' in md
    assert '| HSTU | OneRec |' in md
    assert 'Sketch the two paths from memory' not in md
    assert '#### Interview follow-ups' in md and '#### AI interviewer prompt' not in md
    page.uncheck('input[value=followups]')
    page.check('input[value=checks]')
    # Exercise the print action and inspect the resulting browser PDF.
    page.evaluate('window.print = () => window.dispatchEvent(new Event("beforeprint"))')
    page.click('#print')
    assert page.locator('#print-pack article').count() == 1
    pdf = fitz.open(stream=page.pdf(format='A4'), filetype='pdf')
    words = ' '.join(p.get_text() for p in pdf)
    assert 'Knowledge graph' in words and 'How do you control cost?' in words
    assert 'Playground ·' not in words and 'Download Markdown' not in words
    assert 'Self-check' in words and 'Interview follow-ups' not in words
    assert 'Sketch the two paths from memory' not in ' '.join(words.split())
    links = [link for p in pdf for link in p.get_links()]
    assert any(link.get('uri', '').startswith('https://arxiv.org/') for link in links)
    assert any(link['kind'] in (fitz.LINK_GOTO, fitz.LINK_NAMED) for link in links)
    # Render the full curriculum with identical DOM and both print styles.
    page.click('#all')
    page.uncheck('input[value=checks]')
    page.click('#print')
    pack = page.locator('#print-pack .reader')
    assert pack.locator('article').count() == len(ids)
    assert pack.locator('[id$="-practice"], details, input, button').count() == 0
    before_css = page.locator('head style').text_content()
    legacy_css = before_css.split('@media print{')[0] + """
@page{margin:17mm}
@media print{.reader{max-width:none;padding:0;font:10.5pt/1.4 Georgia,serif}.reader article{break-before:page;border:0;margin:0}
.reader h1,.reader h2,.reader h3,.reader h4,.reader h5,.reader dt{break-after:avoid}.reader p,.reader li{orphans:3;widows:3}}
"""
    page.emulate_media(media='print')
    assert pack.locator('.pack-chapters').evaluate('(e)=>getComputedStyle(e).columnCount') == '2'
    assert pack.locator('section table').first.evaluate(
        '(e)=>e.getBoundingClientRect().width / e.closest(".reader").getBoundingClientRect().width') > .95
    page.emulate_media(media=None)
    compact_bytes = page.pdf(format='A4', prefer_css_page_size=True)
    page.locator('head style').evaluate(
        '(style, css) => style.textContent = css', legacy_css)
    legacy_bytes = page.pdf(format='A4', prefer_css_page_size=True)
    page.locator('head style').evaluate(
        '(style, css) => style.textContent = css', before_css)
    if output := os.environ.get('STUDY_PACK_PDF_DIR'):
        output = Path(output)
        output.mkdir(parents=True, exist_ok=True)
        (output / 'before.pdf').write_bytes(legacy_bytes)
        (output / 'after.pdf').write_bytes(compact_bytes)
    with fitz.open(stream=legacy_bytes, filetype='pdf') as legacy, \
            fitz.open(stream=compact_bytes, filetype='pdf') as compact:
        print(f'All {len(ids)} topics: {len(legacy)} legacy pages, {len(compact)} compact pages')
        assert len(compact) < len(legacy)
        def body_chars(document):
            # Ignore page-margin headers and repeated table column labels;
            # line wrapping and column order must not affect content parity.
            text = ''.join(p.get_text(clip=fitz.Rect(0, 40, p.rect.width, p.rect.height-38))
                           for p in document)
            text = re.sub(r'Topic\s+Connected\s+topic\s+Relationship', '', text)
            # The legacy pagination splits the evaluation taxonomy table and
            # repeats its header; the compact PDF fits it on one page. Require
            # at least one real header, then normalize pagination repetitions.
            taxonomy_header = r'Observation\s+Likely\s+failure\s*/\s*next\s+test'
            assert re.search(taxonomy_header, text)
            text = re.sub(taxonomy_header, '', text)
            return Counter(re.sub(r'\s+', '', text))
        old_chars, new_chars = body_chars(legacy), body_chars(compact)
        assert old_chars == new_chars, (old_chars - new_chars, new_chars - old_chars)
        for p in compact:
            assert abs(p.rect.width - 595.28) < 2 and abs(p.rect.height - 841.89) < 2
            assert p.get_text(clip=fitz.Rect(0, 40, p.rect.width, p.rect.height-38)).strip()
            for word in p.get_text('words'):
                assert word[0] >= 12*72/25.4 - 2 and word[2] <= p.rect.width - 12*72/25.4 + 2
    page.emulate_media(media='screen')
    page.click('#none')
    page.check('input[value=dcn-v2]')
    page.check('input[value=checks]')
    # Verify a practice-only pack across multiple topics, and a graph-only pack.
    page.check('input[value=deepfm]')
    for key in ['checks','learn','graph']:
        page.uncheck(f'input[value={key}]')
    assert page.locator('#offline').is_disabled()
    for key in ['recall','aiPrompt']:
        page.check(f'input[value={key}]')
    with page.expect_download() as downloaded:
        page.click('#offline')
    downloaded.value.save_as(offline)
    reader.reload()
    assert reader.locator('article').count() == 2
    assert reader.get_by_role('heading', name='AI interviewer prompt', exact=True).count() == 2
    assert reader.locator('[id$="-learn"], table').count() == 0
    assert reader.locator('#offline-theme').inner_text() == 'Theme: Auto'
    assert reader.locator('#offline-toc').is_visible()
    assert reader.locator('article').evaluate_all(
        'articles=>articles.every(a=>a.querySelector("p")?.textContent.trim())')
    for key in ['recall','aiPrompt']:
        page.uncheck(f'input[value={key}]')
    page.check('input[value=graph]')
    page.click('#print')
    assert page.locator('#print-pack table').count() > 0
    assert page.locator('#print-pack article, #print-pack a[href^="#topic-"]').count() == 0
    with page.expect_download() as downloaded:
        page.click('#offline')
    downloaded.value.save_as(offline)
    reader.reload()
    assert reader.locator('article').count() == 0
    assert not reader.locator('#offline-toc').is_visible()
    assert reader.locator('#offline-theme').is_visible()
    browser.close()
    server.shutdown()
    print('Passed offline HTML, Markdown and linked PDF checks')
