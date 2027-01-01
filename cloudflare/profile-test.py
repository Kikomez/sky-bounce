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
        if 'period=games' in url.query:result={'rows':[{'played':1700000000000,'published':1700300000000,'device':'abcdef','points':130,'delayed':1}]*12+[{'published':1700300000000,'points':9}]}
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
    p.wait_for_selector('#rows li')
    assert p.locator('#rows li').count()==13
    assert p.locator('#rows li > *').count()==39
    assert 'ABCDEF' not in p.inner_text('#rows')
    def layout():
        return p.evaluate('''() => {
          const panel=document.querySelector('#panel'), section=panel.querySelector('section')
          const buttons=Array.from(panel.querySelectorAll('footer button'))
          const positions=()=>buttons.map(b=>b.getBoundingClientRect().top)
          const initial=positions()
          section.scrollTop=section.scrollHeight
          return buttons.every((b,i)=>{
            const r=b.getBoundingClientRect()
            return r.top===initial[i]&&r.top>=0&&r.bottom<=innerHeight-8&&r.left>=0&&r.right<=innerWidth
          }) && panel.scrollHeight<=panel.clientHeight+1 && section.scrollTop>0 &&
          !Array.from(section.querySelectorAll('*')).some(el=>el.scrollHeight>el.clientHeight+1&&['auto','scroll'].includes(getComputedStyle(el).overflowY))
        }''')
    for w,h in [(390,667),(320,480),(430,830),(844,390),(1024,600)]:
        p.set_viewport_size({'width':w,'height':h})
        p.evaluate("ranks('games')")
        p.wait_for_selector('#rows li')
        assert layout(),('ranking',w,h)
        p.evaluate("document.getElementById('help').click()")
        assert layout(),('help',w,h)
        p.evaluate("results({points:130,hits:0,tick:3600,maxCombo:1,perfects:0,coins:5,prizes:Array(90).fill('Premio')})")
        p.evaluate("""()=>{
          $('published').dataset.key='test'
          showStanding('test',{points:442,pos:1},{place:4,target:156,opponent:'Luna'},130)
        }""")
        assert p.inner_text('#published')=='✓ Guardada · 130 pts'
        assert p.inner_text('#standing')=='Esta partida quedaría #4 · Récord #1'
        assert p.evaluate("()=>{const s=panel.querySelector('section');return s.scrollHeight<=s.clientHeight+1}"),('collapsed',w,h)
        p.click("#moreEnd summary")
        assert p.inner_text('#nextGoal')=='Supera a Luna · 157 pts'
        p.wait_for_function("document.getElementById('moreEnd').open")
        assert layout(),('summary',w,h)
    p.evaluate('''()=>{
      $('published').dataset.key='leader'
      showStanding('leader',{points:442,pos:1},{place:1,target:null},328)
    }''')
    assert p.inner_text('#standing')=='★ Mantienes el liderazgo mundial'
    assert p.inner_text('#recordEnd')=='Récord 442 · A 115 pts de superarlo'
    assert p.evaluate('''()=>{
      const play=(points,perfects)=>roundHighlight({mode:3,hits:10,points,perfects})
      return [play(100,2),play(100,3),play(100,2),play(125,2),play(120,2)]
    }''')==['','Mejor precisión de hoy · 30%','','+25 % sobre tu media de 3 partidas','Tu segunda mejor marca semanal']
    print('Single scroll area and fixed buttons OK in five viewports')
    assert not errors,errors[:2]
    print('Profile OK: conflict, availability, rename, devices, backup and delayed scores')
    browser.close()
