"""Exercise old and new purchases against real UI with isolated storage."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import json,os
root=Path(__file__).parent/'build'/'pages'
site='https://sky-bounce.pages.dev'
player=dict(coins=20000,xp=650,skin=0,owned=['skin13','trail22'],mastery={'13':2254,'0':39},evolution={'13':3},pad=19,world=0,badges=[],daily={},trail=0)
initial=dict(skyPlayer=json.dumps(player),skyScores='[{"points":442}]',skyKey='a'*64,skyAlias='Sol')
posts=[]
backup={}
def intercept(route):
    req=route.request
    url=urlparse(req.url)
    if req.method=='POST' and url.path.endswith('/scores'):posts.append(req.post_data)
    if url.path.endswith('/backup'):
        data=req.post_data_json
        if data['op']=='save':backup['payload']=data['payload']
        return route.fulfill(json=backup)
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
    js=p.evaluate
    assert js("!gearLock('pad',19,0)&&!gearLock('trail',22,0)&&gearLock('pad',12,0).remaining===361")
    assert js("grade('pad',16)===4 && grade('trail',15)===3 && grade('trail',24)===5 && grade('pad',21)===6")
    assert js("!gearLock('skin',19,0)&&!gearLock('world',4,0)&&!gearLock('pad',7,0)")
    js("club('shop','pad')")
    card='[data-key="pad"][data-index="12"]'
    p.click(card)
    assert '361 rebotes' in p.inner_text('#panel .gearLock')
    cost=js("cost('pad',12)")
    p.click('#panel footer .primary')
    assert js("profile.coins")==20000-cost
    assert js("profile.pad===19 && owns('pad',12) && !profile.legacyGear.includes('pad12')")
    p.reload()
    p.wait_for_function("typeof mission==='function'")
    assert js("gearLock('pad',12,0).remaining===361 && !gearLock('pad',19,0)")
    js("club('bag','pad')")
    p.click(card)
    assert 'EQUIPAR' not in p.inner_text('#panel footer')
    p.click('#panel footer .primary')
    assert js("demo.look.pad===12 && profile.pad===19 && !equip(demo.look)")
    p.click('#panel footer button:last-child')
    js("heroPage(13)")
    p.click('#panel footer .primary')
    assert js("profile.skin===13 && profile.pad===19")
    js("club('bag','pad')")
    p.click(card)
    p.click('#panel footer .primary')
    assert js("profile.pad===12")
    js("detail('skin',0)")
    p.click('#panel footer .primary')
    assert js("profile.skin===0 && profile.pad===19 && profile.coins")==20000-cost
    p.reload()
    p.wait_for_function("typeof mission==='function'")
    assert js("savedLook(13).pad===12 && savedLook(0).pad===19")
    assert js("""()=>{
      const count=profile.coins
      earnHits(0,361)
      if(!equip({...profile,pad:12})||profile.coins!==count)return false
      for(const [k,i,threshold] of [['pad',20,5000],['trail',24,5000],['pad',21,15000],['trail',25,15000]]){
        const look={...profile,[k]:i}
        if(!buy(look,cost(k,i)))return false
        if(mastery(0).hits<threshold){
          if(profile[k]===i||equip(look))return false
          earnHits(0,threshold-mastery(0).hits)
        }
        if(!equip(look)||profile[k]!==i)return false
        render(1)
      }
      return true
    }""")
    p.reload()
    p.wait_for_function("typeof mission==='function'")
    assert js("profile.pad===21 && profile.trail===25 && savedLook(13).pad===12")
    assert js('''async()=>{
      const code=randomId(),before=snapshot()
      await cloudRequest(code,'save',before)
      const restored=await cloudRequest(code,'read')
      return restored.text===before && restored.saved.profile.loadouts[13].pad===12
    }''')
    js("club('shop'); fitting({...profile})")
    p.click('[aria-label="Siguiente Personajes"]')
    assert js("demo.look.skin===1 && demo.look.pad===19 && profile.pad===21")
    p.click('[aria-label="Siguiente Bases"]')
    p.click('[aria-label="Anterior Personajes"]')
    assert js("demo.look.skin===0 && demo.look.pad===20 && demo.look.trail===25")
    js("panel.close();profile.owned.push(...ensembleKeys.map((k,j)=>k+ensembles[0].parts[j]));profile.evolution[13]=0;profile.mastery[13]=0")
    assert js("complete(ensembles[0]) && !equip(setLook(ensembles[0])) && profile.skin===0")
    assert not errors and not posts,(errors[:2],posts[:1])
    print('Legacy grant, reserved purchase, preview, switch, saved outfits and four evolution pieces OK')
    browser.close()
