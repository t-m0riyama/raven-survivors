"""Reproducible siege timing with the real attack, spawn, movement and reward loops."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=dict(width=390,height=844),has_touch=True)
    page.goto(Path("index.html").resolve().as_uri())
    if "--stress" in sys.argv:
        for light in (False,True):
            page.reload()
            print(page.evaluate("""light=>new Promise(resolve=>{
              save.sound=false;save.wins=1;runKind=WAR;start()
              if(light){detail=1;resize()}
              for(let i=0;i<18;i++)addTroops(null,6)
              p.y=war.fort.y+160
              war.wave=war.spawn=999
              for(let j=0;j<120;j++){
                enemy()
                Object.assign(foes.at(-1),point(p,65+j,j*2.4),{hp:1e8,max:1e8})
              }
              const stamps=[]
              function sample(now){
                inv=.25
                for(const q of war.units)q.hp=6*soldierHP(q.k)
                stamps.push(now)
                if(stamps.length<151)return requestAnimationFrame(sample)
                resolve({light,detail,fps:120000/(now-stamps[30]),soldiers:troopCount(),enemies:foes.length})
              }
              requestAnimationFrame(sample)
            })""",light),flush=True)
        browser.close()
        sys.exit()
    for hero in range(3):
        page.reload()
        result=page.evaluate("""([hero,protectedRun,veteran])=>{
          let seed=42
          Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
          save.sound=false;save.open.fill(true);save.wins=1;save.partners=[1,0,-1]
          save.perks=caps.map(v=>Math.floor(v*.7))
          if(veteran){
            save.perks=[...caps]
            soulBook.known=[1,2,3,4]
            soulBook.equipped[hero]=3
            save.training[hero].levels=[2,2,2]
          }
          runKind=WAR;id=hero;moon=hero;start()
          const log=[]
          for(let i=0;i<60*900&&mode!=="end";i++){
            if(mode==="up")menu.querySelector(".card").click()
            if(mode==="absorb")resolveSoul(-1)
            if(mode==="reinforce")menu.querySelectorAll("[data-force]")[war.taken===1?1:0].click()
            if(mode!=="run")continue
            if(protectedRun)inv=2
            const f=war.fort, boss=foes.find(e=>e.b)
            const target=boss|| (shielded(f)&&dist(f)<390?f.towers.find(e=>e.hp):f)
            const dir=angle(p,target)+(boss&&dist(boss)<95?1.8:0)
            formation(boss?0:dist(f)<390?1:2)
            stick={x:0,y:0,u:25*Math.cos(dir),v:25*Math.sin(dir)}
            if(!boss&&dist(f)<360&&dist(target)<50)stick=null
            if(veteran && (boss?.warn<.15 && boss.warn>0 || foes.some(e=>!e.b && e.warn>0&&e.warn<.1&&dist(e)<70)))dash(-Math.sin(dir),Math.cos(dir))
            update(1/60)
            if(i%1800===0)log.push([Math.round(t),Math.round(p.y),Math.round(p.hp),troopCount(),kills,Math.ceil(f.gate.hp)])
            if(foes.length>120||troopCount()>120)throw Error("population limit")
          }
          return [mode,warStats(),t,log]
        }""",[hero,"--protected" in sys.argv,"--veteran" in sys.argv])
        print(hero,result if "--log" in sys.argv else result[:3],flush=True)
        # A run stuck on a choice screen or out of time is not a result.
        assert result[0]=="end", result
        if "--protected" in sys.argv:
            assert result[1]["forts"]==3, result
    browser.close()
