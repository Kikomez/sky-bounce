"""Profile interactions in a phone viewport. No traffic leaves the test context."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import json,os
root=Path(__file__).parent/'build'/'pages'
site='https://sky-bounce.pages.dev'
identity={'skyKey':'a'*64,'skyAlias':'Sol','skyPlayer':'{"coins":124,"xp":995}'}
names=['Sol']
def serve(route):
    req=route.request
    url=urlparse(req.url)
    assert url.hostname=='sky-bounce.pages.dev'
    if url.path.startswith('/api/'):
        body=req.post_data_json if req.method=='POST' else {}
        op=body.get('op')
        result={}
        if op=='available':result={'available':body['alias']!='Luna'}
        if op=='rename':
            if body['alias']=='Luna':return route.fulfill(status=409,json={})
            names.append(body['alias'])
        if op=='profile':result={'name':names[-1],'devices':[{'current':1,'label':'abcdef','seen':1700000000000}]}
        if 'period=games' in url.query:result={'rows':[{'played':1700000000000,'published':1700300000000,'device':'abcdef','points':130,'delayed':1}]}
        if url.path.endswith('/scores') and 'period=games' not in url.query:result={'rows':[]}
        return route.fulfill(json=result)
    file=root/(url.path[1:] or 'index.html')
    if file.is_file():return route.fulfill(path=file)
    route.abort()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    ctx=browser.new_context(service_workers='block',viewport={'width':390,'height':844},storage_state={'cookies':[],'origins':[{'origin':site,'localStorage':[{'name':k,'value':v} for k,v in identity.items()]}]})
    ctx.route('**/*',serve)
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(12000)
    p.goto(site)
    p.click('#identity')
    p.fill('#alias','Luna')
    p.wait_for_selector('#suggestions button')
    p.click('dialog footer button.primary')
    assert p.evaluate('localStorage.skyAlias')=='Sol'
    p.fill('#alias','Nube')
    p.get_by_text('Disponible · Se reserva',exact=False).wait_for()
    p.click('dialog footer button.primary')
    p.wait_for_function("localStorage.skyAlias==='Nube'")
    p.click('#identity')
    p.click('#devices')
    p.get_by_text('Este navegador',exact=False).wait_for()
    p.click('dialog footer button.primary')
    p.click('#secure')
    assert p.locator('#copyCode').count()==0
    p.keyboard.press('Escape')
    p.evaluate("ranks('games')")
    p.get_by_text('Sincronizada',exact=False).wait_for()
    assert 'ABCDEF' in p.inner_text('#rows')
    assert not errors,errors[:2]
    print('Profile OK: conflict, availability, rename, devices, backup and delayed scores')
    browser.close()
