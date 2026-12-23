"""Simulate two isolated origins. All browser requests are served from local files."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import os

out=Path(__file__).parent/'build'
source='https://kikomez.github.io/sky-bounce/'
target='https://sky-bounce.pages.dev'
data={'skyKey':'a'*64,'skyAlias':'Sol','skyPlayer':'{"coins":124,"xp":990}',
      'skyScores3':'[{"points":818}]','skyCloud':'{"code":"synthetic"}',
      'skyPending:'+'a'*32:'{"mode":3}'}

def route(req):
    url=urlparse(req.request.url)
    folder=out/('redirect' if url.hostname=='kikomez.github.io' else 'public')
    file=url.path.rsplit('/',1)[1] or 'index.html'
    if file=='traslado': file='traslado.html'
    if file in ('bridge.js','index.html','traslado.html'):
        req.fulfill(path=folder/file)
    else:
        req.abort()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    for clash in [False,True]:
        ctx=browser.new_context(service_workers='block',storage_state={'cookies':[], 'origins':[
          {'origin':source.split('/sky-bounce')[0],'localStorage':[{'name':k,'value':v} for k,v in {**data,'otherApp':'not part of this game'}.items()]},
          {'origin':target,'localStorage':[{'name':'skyKey','value':'b'*64}] if clash else []}]})
        ctx.route('**/*',route)
        p=ctx.new_page()
        p.set_default_timeout(6500)
        p.goto(source+'?duelo=45#sala=TEST')
        with p.expect_popup() as event:p.click('#move')
        child=event.value
        child.set_default_timeout(6500)
        child.click('#move')
        if clash:
            child.get_by_text('Ya hay datos',exact=False).wait_for()
            assert child.evaluate('({...localStorage})')=={'skyKey':'b'*64}
            assert not p.evaluate('localStorage.skyTransferDone')
        else:
            p.wait_for_selector('#play')
            assert child.evaluate('({...localStorage})')==data
            assert child.eval_on_selector('#play','el=>el.href')==target+'/?duelo=45#sala=TEST'
        assert all(p.evaluate('k=>localStorage.getItem(k)',k)==v for k,v in data.items())
        ctx.close()
    print('Profile transfer, pending scores, duel links, origin isolation and collision protection OK')
    browser.close()

def full_route(req):
    url=urlparse(req.request.url)
    if url.hostname=='kikomez.github.io':
        return route(req)
    name=url.path.strip('/') or 'index.html'
    if name in ['bienvenida','traslado']: name+='.html'
    f=out/'public'/name
    if url.hostname=='sky-bounce.pages.dev' and f.is_file() and not name.startswith('_'):
        req.fulfill(path=f)
    else:
        req.abort()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    ctx=browser.new_context(service_workers='block',storage_state={'cookies':[], 'origins':[
        {'origin':'https://kikomez.github.io','localStorage':[{'name':k,'value':v} for k,v in data.items()]}]})
    ctx.route('**/*',full_route)
    original=ctx.new_page()
    original.goto(source)
    original.click('summary')
    with original.expect_download() as download:original.click('#save')
    secret=original.inner_text('#code')
    assert len(secret)==32
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(5000)
    p.goto(target)
    p.wait_for_selector('#fresh')
    assert not p.evaluate('localStorage.skyKey')
    p.click('summary')
    p.once('dialog',lambda d:d.accept('0'*32))
    p.set_input_files('#file',download.value.path())
    p.get_by_text('Comprueba el archivo',exact=False).wait_for()
    assert not p.evaluate('localStorage.skyKey')
    p.once('dialog',lambda d:d.accept(secret))
    p.set_input_files('#file',download.value.path())
    p.get_by_text('Progreso copiado',exact=False).wait_for()
    assert p.evaluate('({...localStorage})')==data
    print('Encrypted transfer and rejection of an invalid code OK')
    p.evaluate('localStorage.clear()')
    p.goto(target)
    p.click('#fresh')
    p.wait_for_function('!!localStorage.skyKey')
    p.wait_for_timeout(1200)
    print(errors[:3],p.url,p.locator('#publicName').inner_text())
    assert not errors
    assert len(p.evaluate('localStorage.skyKey'))==64
    browser.close()
