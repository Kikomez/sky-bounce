"""Simulate two isolated origins. All browser requests are served from local files."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import os,subprocess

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

def full_route(req):
    url=urlparse(req.request.url)
    if url.path=='/api/traslado':
        assert req.request.method=='POST'
        assert req.request.all_headers()['origin']=='https://kikomez.github.io'
        blob=req.request.post_data_buffer
        assert data['skyKey'].encode() not in blob
        html=subprocess.check_output(['node','--input-type=module','-e',worker],input=blob,cwd=out)
        req.fulfill(content_type='text/html',body=html)
        return
    if url.hostname=='kikomez.github.io':
        return route(req)
    name=url.path.strip('/') or 'index.html'
    if name in ['bienvenida','traslado','entrada']: name+='.html'
    f=out/'public'/name
    if url.hostname=='sky-bounce.pages.dev' and f.is_file() and not name.startswith('_'):
        req.fulfill(path=f)
    else:
        req.abort()

worker="""
import worker from './test-worker.mjs'
import {readFileSync} from 'node:fs'
const body=readFileSync(0)
const res=await worker.fetch(new Request('https://sky-bounce.pages.dev/api/traslado',{method:'POST',headers:{Origin:'https://kikomez.github.io','Content-Type':'text/plain','Content-Length':String(body.length)},body}),{SKY_PHASE:'live'})
if(res.status!==200)throw Error(res.status)
process.stdout.write(await res.text())
"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    for case in ['transfer','new','clash','existing']:
        before={'otherApp':'unrelated'}
        if case!='new':before.update(data)
        after={'clash':{'skyKey':'b'*64},'existing':{**data,'skyPlayer':'{"coins":901,"xp":998}'}}.get(case,{})
        ctx=browser.new_context(service_workers='block',storage_state={'cookies':[], 'origins':[
          {'origin':source.split('/sky-bounce')[0],'localStorage':[{'name':k,'value':v} for k,v in before.items()]},
          {'origin':target,'localStorage':[{'name':k,'value':v} for k,v in after.items()]}]})
        ctx.route('**/*',full_route)
        p=ctx.new_page()
        p.set_default_timeout(12000)
        p.on('pageerror',lambda e: print('error',str(e)[:100]))
        p.on('console',lambda msg:print(msg.text[:110]) if msg.type=='error' and 'Refused' in msg.text else None)
        p.goto(source+'?duelo=45#sala=TEST',wait_until='commit')
        if case=='clash':
            p.get_by_text('Ya hay datos',exact=False).wait_for()
            assert p.evaluate('({...localStorage})')==after
        else:
            p.wait_for_url(target+'/?duelo=45#sala=TEST')
            p.wait_for_function('!!localStorage.skyKey')
            if case!='new':
                assert p.evaluate('localStorage.skyAlias')=='Sol'
                assert p.evaluate('JSON.parse(localStorage.skyPlayer).coins')==(901 if case=='existing' else 124)
                assert p.evaluate('localStorage.otherApp') is None
                assert p.evaluate('localStorage.skyCloud')==data['skyCloud']
                assert p.evaluate('localStorage["skyPending:"+"a".repeat(32)]')==data['skyPending:'+'a'*32]
        assert len(ctx.pages)==1
        assert next(o for o in ctx.storage_state()['origins'] if o['origin']=='https://kikomez.github.io')['localStorage']
        print('Same tab OK',case)
        ctx.close()
    ctx=browser.new_context(service_workers='block',storage_state={'cookies':[], 'origins':[
        {'origin':'https://kikomez.github.io','localStorage':[{'name':k,'value':v} for k,v in data.items()]}]})
    ctx.route('**/*',full_route)
    original=ctx.new_page()
    original.goto(source+'?archivo=1')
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
