"""Run with Playwright, Chromium and PyMuPDF to inspect the exported files."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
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
    for script in ('study.js', 'study-pack.js'):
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
    assert reader.locator('[id$="-practice"]').count() == 0
    assert reader.locator('details,script,input,button,[id$="-play"]').count() == 0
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
    assert reader.locator('article').evaluate_all(
        'articles=>articles.every(a=>a.querySelector("p")?.textContent.trim())')
    for key in ['recall','aiPrompt']:
        page.uncheck(f'input[value={key}]')
    page.check('input[value=graph]')
    page.click('#print')
    assert page.locator('#print-pack table').count() > 0
    assert page.locator('#print-pack article, #print-pack a[href^="#topic-"]').count() == 0
    browser.close()
    server.shutdown()
    print('Passed offline HTML, Markdown and linked PDF checks')
