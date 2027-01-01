"""Campaign smoke test with a 5.x player, local assets and intercepted network."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import json,os
root=Path(__file__).parent/'build'/'pages'
site='https://sky-bounce.pages.dev'
player=dict(coins=600,xp=16422,skin=13,owned=['skin13'],mastery={'13':2254},evolution={'13':2,'1':2},pad=0,world=0,badges=[],daily={},trail=0)
initial=dict(skyPlayer=json.dumps(player),skyScores='[{"points":442}]',skyKey='a'*64,skyAlias='Sol')
posts=[]
def intercept(route):
    req=route.request
    url=urlparse(req.url)
    if req.method=='POST' and url.path.endswith('/scores'):posts.append(req.post_data)
    if url.path.startswith('/api/'):return route.fulfill(json={'rows':[]})
    f=root/(url.path[1:] or 'index.html')
    if f.is_file():return route.fulfill(path=f)
    route.abort()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    ctx=browser.new_context(service_workers='block',viewport={'width':390,'height':665},storage_state={'cookies':[],'origins':[{'origin':site,'localStorage':[{'name':k,'value':v} for k,v in initial.items()]}]})
    ctx.route('**/*',intercept)
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(5000)
    p.goto(site)
    p.wait_for_function("typeof mission==='function'")
    assert 'Brote · Mítico' in p.inner_text('#heroName')
    assert p.evaluate('profile.evolution[1]===2')
    p.click('#heroName')
    assert p.is_disabled('#panel footer .primary')
    assert '2.254 rebotes' in p.inner_text('.heroProgress')
    assert '2.746 para Celestial' in p.inner_text('.heroProgress')
    for _ in range(3):p.click('#modelHero')
    for w,h in [(390,640),(320,480),(844,390),(390,844)]:
        p.set_viewport_size(dict(width=w,height=h))
        for tab in range(3):
            p.click(f'[data-tab="{tab}"]')
            assert p.evaluate('''()=>{
              const el=panel.querySelector('.heroText')
              return el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1 &&
                panel.scrollHeight<=panel.clientHeight+1 && $('modelHero').getBoundingClientRect().top>0
            }'''),(w,h,tab)
    p.click('[data-tab="1"]')
    p.click('[data-form="5"]')
    assert 'Vista previa' in p.inner_text('.heroTop')
    p.click('[data-form="3"]')
    p.click('[data-tab="2"]')
    p.click('[data-path="0"]')
    p.click('[data-dye="1"]')
    for _ in range(3):p.click('#panel footer .primary')
    assert p.evaluate('profile.coins===480&&profile.enamel[13]===1&&profile.paths[13]===0')
    p.click('#choose')
    p.click('#panel .list button:first-child')
    assert p.locator('[data-quest]:disabled').count()==14
    p.click('[data-quest="0"]')
    p.click('#panel footer .primary')
    p.click('#cast')
    assert p.evaluate("run.shield")
    p.evaluate("pause()")
    p.click('#panel footer .primary')
    p.evaluate("""()=>{
     for(let i=0;i<15;i++){
      if(i){panel.close();launch(i)}
      for(let j=0;j<8000&&state==='play';j++){
       const q=run.quest
       const b=run.balls[0]
       input=b.x
       if(b.y<.64&&q.strikes.some(s=>q.age+2-s.start>=95-q.zone*7)){
        input=[.15,.5,.85].find(x=>q.strikes.every(s=>Math.abs(x-s.x)>.12))
       }
       if(!run.shield)castSpell()
       tick()
       if(j%120===0)render(j/60)
      }
      if(campaign.cleared!==i+1)throw Error('mission '+i+' '+JSON.stringify(run.quest))
     }
    }""")
    assert p.evaluate("profile.coins===1280&&profile.shards===15")
    p.reload()
    p.wait_for_function("typeof mission==='function'")
    assert p.evaluate("campaign.cleared===15 && profile.paths[13]===0 && profile.owned.includes('skin13')")
    assert p.evaluate('localStorage.skyScores')==initial['skyScores']
    p.evaluate("""()=>{
      for(let i=0;i<4;i++){
       profile.skin=i;launch(0);castSpell()
       if(![run.quest.freeze===120,run.shield,run.quest.timer===480,run.quest.timer===600][i])throw Error('power '+i)
       for(let j=0;j<180;j++){input=run.balls[0].x;tick()}
       render(1)
      }
      finishQuest(run,true);panel.close();home()
      if(profile.coins!==1280)throw Error('duplicate rewards')
      start();castSpell();if(run.quest||run.shield||run.mode!==0)throw Error('competitive')
    }""")
    assert not errors and not posts,(errors[:2],posts[:1])
    print('Migration, workshop, 15 missions, four powers, rewards, reload and isolation OK')
    browser.close()
