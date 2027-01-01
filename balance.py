"""Compare simulated boss combat times at four progression tiers."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
    b=pw.chromium.launch()
    p=b.new_page(viewport=dict(width=390,height=844))
    p.goto(Path('index.html').resolve().as_uri())
    print(p.evaluate("""compareSouls=>{
    save.sound=false
    save.open.fill(true)
    save.partners=[1,0,-1]
    let seed
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const runs=[]
    const loadouts = [[],[1],[2],[3],[4],[1,3],[2,4]]
    for(const slots of (compareSouls ? loadouts : [[]]))
    for(id=0;id<3;id++)for(let tier=0;tier<4;tier++){
      const times=[]
      for(let j=0;j<3;j++){
        seed=42+j
        save.perks=caps.map(n=>Math.floor(n*tier/3))
        save.training[id].levels=[0,1,2].map(()=>Math.floor(2*tier/3))
        const grade=[0,1,3,4][tier],max=tier===3
        save.bag=tier?[id,3,4].map((type,s)=>{
          const stats=Array(8).fill(0),base=[0,1,5][s]
          stats[base]=[4,12,8][s]+grade*[2,5,3][s]+(max?[10,25,10][s]:0)
          for(const i of [0,2,1,3,4].filter(i=>i!==base).slice(0,grade))stats[i]=[6,18,6,6,9][i]
          return {uid:s+1,type,grade,set:0,stats}
        }):[]
        save.loadouts[id]=tier?[1,2,3]:[0,0,0]
        start();t=300;stage=2;nextElite=300;nextSite=3;nextRite=3;inv=200
        if(slots.length) {
          setSoulForm(slots);p.hp=p.max
        // Jump to the boss without applying 300 seconds of simulated drain.
        if(id===2)judgment.drainAt=t+1
        }
        enemy(2);const e=foes[0];Object.assign(e,point(p,170,j*2))
        for(const i of choices())L[i]=i?5:8
        evolved=true;awake=[0,8,15][j];awakeDuration=15
        for(let x=0;x<5400&&mode==="run";x++){
          const a=angle(p,e)+(dist(e)>105?0:1.7)
          stick={x:0,y:0,u:25*Math.cos(a),v:25*Math.sin(a)}
          update(1/60)
        }
        times.push(+(t-300).toFixed(2))
      }
      runs.push([...(compareSouls?[formFor(slots)]:[]),id,tier,...times.sort((a,b)=>a-b)])
    }
    return runs
    }""","--souls" in sys.argv))
    b.close()
