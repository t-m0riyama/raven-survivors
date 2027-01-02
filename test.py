from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
    b=pw.chromium.launch()
    page=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
    errors=[]
    page.on("pageerror",lambda e:errors.append(e.stack))
    page.goto(Path("index.html").resolve().as_uri())
    page.set_default_timeout(2500)
    # Loading parses 3.6MB of inlined assets; slow on a busy CI runner.
    page.set_default_navigation_timeout(15000)
    # Campaign lock and migration from a save with only the original six modes.
    page.evaluate("save.sound=false;routes()")
    assert page.get_by_role('button',name='⚔ 冥界大戦').is_disabled()
    page.evaluate("journalPage(WAR)")
    assert page.locator(".ledger .gold").is_disabled()
    page.evaluate("save.challenges.length=6;save.challenges[2].best=34;save.wins=1;save.open.fill(true);persist()")
    page.reload()
    assert page.evaluate("save.challenges[2].best===34 && save.challenges[WAR].wins===0")
    page.get_by_text("戦場選択",exact=True).tap()
    page.get_by_role("button",name="⚔ 冥界大戦").tap()
    page.locator(".gold").tap()
    assert page.evaluate("war.units.length===2 && troopCount()===12 && !site && !altar")
    page.locator('[data-formation="1"]').tap()
    page.keyboard.press('3')
    assert page.evaluate("war.formation===1")
    page.evaluate("war.ready=0")
    page.keyboard.press('3')
    assert page.evaluate("war.formation===2")
    page.locator('#pause').tap()
    assert not page.locator('#command').is_visible()
    page.get_by_text('再開',exact=True).tap()
    for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate("resize();draw()")
        assert page.locator("#command").evaluate("""el=>{
          const r=el.getBoundingClientRect()
          return r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight && r.top>innerHeight/2
        }""")
    page.set_viewport_size(dict(width=390,height=844))
    assert page.evaluate("""()=>{
      for(id=0;id<3;id++){
        start()
        if(ally&&id===2)return false
        war.morale=100;issueOrder()
        if(war.orders!==1||war.until!==8||war.morale)return false
        for(const q of war.units)wound(q,99999)
        if(troopCount()||war.deaths!==12)return false
        reviveTroops(3)
        if(troopCount()!==3)return false
        for(let i=0;i<30;i++)addTroops(null,6)
        if(troopCount()!==120||war.units.length!==20)return false
        for(const s of [[1],[2],[3],[4],[1,3],[2,4]]){
          setSoulForm(s)
          update(.02);draw()
        }
        start()
        if(troopCount()!==12||war.orders||war.formation||war.perks.size)return false
      }
      id=0;start();war.wave=war.spawn=999
      const q=war.units[0]
      if(!interceptBolt(q)||q.hp!==6*soldierHP(0))return false
      enemy()
      troopHit(foes[0],999999);update(.01)
      if(war.kills!==1||kills!==1||war.stock!==1)return false
      p.hp=0;extraLife=true;update(.01)
      if(p.hp<=0||mode!=="run")return false
      p.hp=0;update(.01)
      return mode==="end" && !war.taken && !journal.badges["6/0"]
    }""")
    # Fast-forward the marches, but exercise real siege, reward and record transitions.
    for moon_id in range(3):
        assert page.evaluate("""m=>{
          moon=m;id=m;runKind=WAR;start()
          for(let k=0;k<18;k++)addTroops(null,6)
          for(let i=0;i<3;i++){
            war.wave=war.spawn=Infinity;xp=0;inv=99
            const f=war.fort
            if(f.i!==i)return false
            p.y=f.y-500;dash(0,-1);update(.01)
            if(p.y<f.y||war.units.some(q=>q.y<f.y))return false
            if(i===2){
              const life=f.gate.hp
              siegeHit(f.gate,1e8,true)
              if(f.gate.hp!==life)return false
              for(const tower of f.towers)siegeHit(tower,1e8,true)
              if(shielded(f))return false
            }
            const old=kills
            siegeHit(f.gate,1e8,true);update(.01)
            const boss=foes.find(e=>e.b)
            if(kills!==old || !boss || boss.b!==[3,4,2][i])return false
            boss.hp=0;update(.01)
            if(war.taken!==i+1||kills!==old+1)return false
            if(i===2)break
            if(mode!=="absorb"||opened!==i)return false
            resolveSoul(m===0?-1:0)
            if(mode!=="reinforce")return false
            menu.querySelectorAll("[data-force]")[m].click()
            if(opened!==i+1||mode!=="run"||!war.perks.has(i*3+m))return false
          }
          return mode==="end"&&opened===3&&journal.history[0].forts===3&&
            save.challenges[WAR].wins===m+1&&!commonTrophies()[3].won
        }""",moon_id)
    page.reload()
    assert page.evaluate('combineRecords(WAR,-1,-1).best.strength.v===120 && [0,1,2,3].every(i=>journal.badges["6/"+i])')
    page.evaluate("journalPage(0)")
    page.get_by_label("前の戦場").tap()
    assert "冥界大戦" in page.locator(".pages").inner_text()
    assert page.evaluate("runKind=0;start();war===null && document.querySelector('#command').hidden")
    assert not errors,errors
    page.evaluate("localStorage.removeItem('ravenSurvivors')")
    page.reload()
    # Load an old save with a defeated golem, then discover a fusion via touch.
    page.evaluate("save.sound=false;village.book[11]=1;delete save.souls;persist()")
    page.reload()
    assert page.evaluate('soulBook.known.join()==="3"')
    page.locator(".gold").tap()
    page.locator(".soul-pick").tap()
    assert page.locator("[data-equip-soul]").count()==2
    assert "雷獄の魔神" not in page.locator(".lineage").inner_text()
    page.locator('[data-equip-soul="3"]').tap()
    page.locator('.gold').tap()
    assert page.evaluate("p.max===175 && soul.initial===3")
    page.evaluate("enemy(1);foes.find(e=>e.b).hp=0;update(.01)")
    assert page.evaluate('mode==="absorb" && soulBook.known.includes(1)')
    frozen=page.evaluate('[t,soul.corruption]')
    page.wait_for_timeout(160)
    assert page.evaluate('[t,soul.corruption]')==frozen
    page.wait_for_timeout(260)
    page.locator('[data-absorb="0"]').tap()
    assert page.evaluate('soul.form===5 && p.max===163 && soulBook.known.includes(5)')
    page.evaluate("screen('run');enemy(2);foes.find(e=>e.b===2).hp=0;update(.01)")
    assert page.evaluate('mode==="end" && journal.history[0].initial===3 && journal.history[0].souls.join()==="3,1"')
    assert '冥炎の覇王' in page.locator('main').inner_text()
    page.reload()
    assert page.evaluate('soulBook.equipped.join()==="3,0,0" && soulBook.known.includes(5)')
    page.evaluate("selectHero(0);soulGallery()")
    assert "雷獄の魔神" in page.locator(".lineage").inner_text()
    page.locator('[data-equip-soul="0"]').tap()
    assert page.evaluate("""()=>{
      save.open.fill(true)
      for(id=0;id<3;id++){
        for(const slots of [[],[1],[2],[3],[4],[1,3],[4,2],[3,4]]){
          start();spawn=99;inv=999;setSoulForm(slots)
          enemy();Object.assign(foes[0],{x:80,y:0,hp:1000000,max:1000000})
          dash(1,0);dodge()
          for(let frame=0;frame<200;frame++)update(1/60)
          draw()
          if((id===2&&ally)||mode!=="run"||soul.form!==formFor(slots))return false
          if(!slots.length && soul.corruption)return false
        }
      }
      id=0;start()
      function absorb(n,i=0){
        soul.pending.push({n,x:10,y:20});offerSoul();resolveSoul(i)
      }
      absorb(4);absorb(3)
      if(soul.stats.move!==1.2||p.max!==125||soul.attacks.length!==2)return false
      absorb(2,1)
      if(soul.form!==6||!soulBook.known.includes(6))return false
      for(let i=0;i<3;i++)absorb(4)
      if(soul.upgrades[4]!==3||soulChoices(4).length)return false
      tickCorruption(10)
      if(soul.corruption!==20||p.hp!==105)return false
      dash(1,0);dodge();dodge()
      if(soul.corruption!==10)return false
      tickCorruption(45)
      if(soul.rage!==8||attackFactor()<2.23||speedFactor()!==1.3)return false
      ascended=true;tickCorruption(.5);draw()
      if(!soul.release)return false
      tickCorruption(7.5)
      if(soul.rage||soul.corruption||soul.release)return false
      start();if(soul.form||soul.cutin||soul.upgrades[4])return false
      absorb(3);hurt(20)
      if(p.hp!==125)return false
      t=graceUntil;hurt(20)
      if(p.hp!==109)return false
      start();absorb(4);p.hp=20
      for(let k=0;k<20;k++)soulKill()
      if(p.hp!==23.75||speedFactor()!==1.25)return false
      spawn=99;enemy();cd.fill(99)
      Object.assign(foes[0],{x:120,y:0,hp:5000,max:5000})
      dash(1,0);update(.19)
      if(!soul.bats.length||foes[0].hp>=5000)return false
      start();absorb(1);dash(1,0)
      if(Math.abs(dashReady-1.8)>.001)return false
      const base=soulPower(1,12)
      awake=1;if(soulPower(1,12)!==base*1.5)return false
      ascended=true;if(soulPower(1,12)!==base*2)return false
      id=2;start();absorb(2);t=45;tickPacts();offerPacts();signPact(1)
      judgment.drainAt=46;t=46;tickCorruption(1);drainSovereign();tickPacts()
      if(p.hp!==p.max-3||ally)return false
      id=0;runKind=3;start();p.hp=20;absorb(4)
      for(let k=0;k<20;k++)soulKill()
      if(p.hp!==20)return false
      runKind=5;start();absorb(3);absorb(1);tickCorruption(10)
      if(p.hp!==1||p.max!==1)return false
      runKind=4;start();absorb(2);p.hp=2;tickCorruption(100)
      if(p.hp!==1||!soul.rage||awake)return false
      runKind=0;start();absorb(3);t=45;tickPacts();offerPacts();signPact(0)
      if(p.max!==87)return false
      grant(10);if(p.max!==105)return false
      absorb(1);if(p.max!==97||p.hp>p.max)return false
      end(false);return true
    }""")
    assert not errors,errors
    page.evaluate("localStorage.removeItem('ravenSurvivors')")
    page.reload()
    page.evaluate("save.open.fill(true);save.partners=[2,2,0];save.sound=false;persist()")
    page.reload()
    assert page.evaluate("save.partners.every(n=>n===-1)")
    for leader in [0,1]:
        page.evaluate('i=>selectHero(i)',leader)
        page.locator('.pair').tap()
        assert page.locator('[data-ally="2"]').count()==0
        assert page.locator(f'[data-ally="{1-leader}"]').count()==1
        assert page.evaluate('i=>{save.partners[i]=2;start();return ally===null}',leader)
    page.evaluate('selectHero(2);choosePartner()')
    assert page.locator('.pair').count()==0
    assert '孤高の冥王' in page.locator('main').inner_text()
    assert page.evaluate("""()=>{
      save.partners[2]=1
      for(runKind=0;runKind<6;runKind++){
        start();spawn=99;inv=10
        if(ally||judgment.casts)return false
        t=.98;update(.01)
        if(p.hp!==p.max)return false
        update(.02)
        if(p.hp!==Math.max(1,p.max-1))return false
        heal(1)
        if(p.hp!==p.max-(runKind===3?1:0))return false
        judgment.charge=1;enemy()
        Object.assign(foes.at(-1),{x:80,y:0,hp:9999})
        update(.01)
        if(judgment.casts!==1)return false
      }
      runKind=0;start();spawn=99;deals.add(1);drainAt=1
      t=.99;update(.02)
      if(p.hp!==p.max-2)return false
      p.hp=1;t=2;update(.01)
      if(p.hp!==1||mode!=="run")return false
      extraLife=true;hurt(10);update(.01)
      if(extraLife||p.hp<=1)return false
      p.hp=1;inv=0;hurt(10);update(.01)
      return mode==="end"&&menu.innerText.includes("冥王の裁き")
    }""")
    for form in range(3):
        assert page.evaluate("""i=>{
          start();spawn=99;cd.fill(99);grid=new Map()
          awake=i?10:0;ascended=i===2
          const interval=[2.4,1.5,.9][i]
          tickJudgment(interval-.02)
          if(judgment.casts||judgment.charge>=1)return false
          tickJudgment(.02)
          if(judgment.casts)return false
          enemy();const foe=foes[0]
          Object.assign(foe,{x:80,y:0,hp:99999,max:99999})
          grid.set(cell(80,0),[foe])
          tickJudgment(.01);draw()
          const shots=judgment.flames
          if(shots.length!==3+i*2||shots[0].radius!==75+i*20)return false
          if(shots[0].power!==[45,50,65][i]+5||Math.abs(shots[1].at-.42)>1e-6)return false
          t=.31;tickJudgment(0)
          if(!foe.poison||foe.hp>=99999||judgment.flames.length!==shots.length-1)return false
          foe.hp=0;t=1.1;tickJudgment(0)
          return !judgment.flames.length&&!ally&&judgment.casts===1
        }""",form)
    assert page.evaluate("""()=>{
      start();grid=new Map()
      const targets=[{x:22},{x:33,elite:1},{x:63,b:2},{x:351,b:1}]
      for(const e of targets){
        e.y=0;e.hp=100
        const key=cell(e.x,0)
        if(!grid.has(key))grid.set(key,[])
        grid.get(key).push(e)
      }
      awake=10;tickJudgment(1.5)
      return judgment.flames.map(f=>f.x).join()==="63,33,22,63,33"
    }""")
    page.evaluate('pauseGame()')
    hp=page.evaluate('p.hp')
    page.wait_for_timeout(1100)
    assert page.evaluate('p.hp')==hp
    assert not errors,errors
    page.evaluate("localStorage.removeItem('ravenSurvivors')")
    page.reload()
    assert page.evaluate("""()=>{
      if(moon!==0)return false
      start()
      t=60;tickMoon()
      if(omens.length)return false
      markStrike(1,75,19,true)
      tickMoon()
      if(omens[0].x!==undefined)return false
      t=61;tickMoon();draw()
      if(omens[0].x!==p.x||omens[0].y!==p.y||p.hp!==p.max)return false
      t=62.21;tickMoon()
      return p.hp<p.max&&omens.length===0
    }""")
    page.reload()
    for town in (False,True):
        if town:
            page.get_by_text('拠点',exact=True).tap()
        page.get_by_text('🏆 トロフィー 0/32',exact=True).tap()
        assert page.locator('.trophies article').count()==32
        assert page.locator('.trophies .won').count()==0
        assert '未クリア' in page.locator('.trophies').inner_text()
        page.get_by_role('button',name='戻る',exact=True).tap()
        assert page.evaluate('mode')==('hub' if town else 'title')
        if town:
            page.locator('[data-nav=home]').tap()
    page.evaluate('save.training[0].xp=752;save.record=100;trophyPage()')
    assert page.locator('.trophies .won').count()==1
    assert '累計 752体' in page.locator('.trophies').inner_text()
    page.reload()
    for town in (False,True):
        if town:
            page.get_by_text('拠点',exact=True).tap()
        page.get_by_role("button",name="戦績").tap()
        page.get_by_role('button',name='戻る',exact=True).tap()
        assert page.evaluate('mode')==('hub' if town else 'title')
    page.reload()
    page.screenshot(path='/tmp/raven-home.png')
    page.locator('.gold').tap()
    for button,name in [('next','アイン・ウォルフ'),('next','モルグラン'),('next','レイブン'),('prev','モルグラン'),('next','レイブン')]:
        page.locator(f'[data-nav={button}]').tap()
        assert page.locator('h2').inner_text()==name
    page.locator('.gold').tap()
    page.wait_for_function('music.currentTime>0 && !music.paused')
    page.wait_for_function('Object.keys(samples).length===5')
    assert page.evaluate('''()=>{silence();weaponSound();return voices.size===2}''')
    page.locator('#sound').tap()
    assert page.evaluate('voices.size===0')
    assert page.evaluate('music.paused')
    page.locator('#sound').tap()
    page.evaluate('p.hp=0;update(.01)')
    page.locator('[data-nav=select]').tap()
    assert page.locator('h2').inner_text()=='レイブン'
    page.locator('.gold').tap()
    page.evaluate('end(false)')
    page.locator('[data-nav=home]').tap()
    assert page.locator('h1').is_visible()
    page.locator('.gold').tap()
    page.locator('.gold').tap()
    session=page.context.new_cdp_session(page)
    for event,x in [('touchStart',100),('touchMove',150)]:
        session.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=[dict(x=x,y=500)]))
    page.wait_for_timeout(200)
    session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))

    assert page.evaluate('p.x>0')
    page.evaluate('for(let i=0;i<16;i++)enemy();heat=100;update(.01);draw()')
    page.wait_for_timeout(280)
    page.screenshot(path='/tmp/raven-run.png')
    page.locator('#pause').tap()
    page.get_by_text('再開').tap()
    assert page.evaluate("""()=>{
        start();save.sound=false
        const e={x:40,y:0,dir:Math.PI,target:{x:0,y:0}}
        mobAttack({...e,k:0},40,Math.PI)
        if(p.hp!==p.max-9)return false
        const bat={...e,k:1}
        mobAttack(bat,40,0)
        inv=0;mobAttack({...e,k:2},40,0)
        if(!bat.dash||p.hp!==p.max-24)return false
        mobAttack({...e,k:3,volley:true},40,0)
        mobAttack({...e,k:3},40,0)
        enemy();const hp=foes[0].max
        t=300;stage=2;update(.01)
        return bolts.length===3&&zones[0].caster&&foes[0].max>hp*2.7&&mobDamage(9)>9
    }""")
    for i in range(3):
        assert page.evaluate('''i=>{id=i;start();heat=100;update(.01);draw();
        if(awake!==15)return false;
        awake=.001;update(.01);draw();return msg===ult[i]&&awake===0}''',i)
        assert page.evaluate('''i=>{id=i;start();save.sound=false;
        for(let j=0;j<60;j++){upgrade();const cards=[...menu.querySelectorAll('.card')];if(mode==='up'&&!cards.length)return false;for(const c of cards){
          if([1,2,3,4,5,6].some(n=>!weapons[i].includes(n)&&c.innerText.includes(items[n])))return false
        }}return true}''',i)
        # A whole normal battle on its own save. With every permanent upgrade each hero
        # wins with room to spare (30 of 30 seeds), so a loss means the balance changed.
        fight=b.new_page(viewport=dict(width=390,height=844))
        fight.on("pageerror",lambda e:errors.append(e.stack))
        fight.goto(Path("index.html").resolve().as_uri())
        result=fight.evaluate('''i=>{
        let seed=42
        Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
        save.sound=false;save.perks=[...caps];id=i;start()
        for(let j=0;j<48000&&mode!='end';j++){
        if(mode==='up'){document.querySelector('.card').click()}

        if(mode==='merchant')document.querySelector('[data-cost="0"]').click()
        if(mode==='absorb')resolveSoul(-1)
        if(mode==='pact')signPact(deals.size?-1:[3,2,-1][i])
        if(mode!=='run')continue
        stick={x:0,y:0,u:30*Math.sin(j/48),v:30*Math.cos(j/48)}
        const target=foes.find(e=>e.b)
        if(target){const a=angle(p,target)+(dist(target)>110?0:1.7);stick.u=30*Math.cos(a);stick.v=30*Math.sin(a)}
        update(1/60);if(j%120===0)draw()
        }return [mode,t,kills,save.open,save.wins]}''',i)
        print(result)
        assert result[0]=='end' and result[4]==1 and result[2]>1500,result
        fight.close()
    for i in range(3):
        assert page.evaluate("""i=>{
          id=i;start();evolved=true;heat=100;update(.01);
          for(let j=0;j<49;j++)awakenKill()
          if(ascended||awakeKills!==49)return false
          awakenKill();awakenKill();draw()
          if(!ascended||awake!==21||ascents!==1||!banner.grand)return false
          enemy();Object.assign(foes.at(-1),{x:50,y:0,hp:20000})
          update(.01);draw()
          if(id===2&&zones.length!==4)return false
          awake=.001;update(.01);draw()
          if(ascended||awake||msg!==grandArts[id]||!banner.grand||!banner.finish)return false
          heat=100;update(.01)
          return !ascended&&awakeKills===0&&awake===15
        }""",i)
    page.set_viewport_size(dict(width=1280,height=720))
    page.evaluate('start();enemy(1);foes[0].hp=0;update(.01);resolveSoul(-1);enemy(2);foes.at(-1).hp=0;update(.01)')
    assert page.evaluate("mode==='end' && save.wins>=1")
    page.reload()
    assert page.evaluate('save.open.every(Boolean)')
    assert not errors,errors
    page.evaluate("localStorage.ravenSurvivors=JSON.stringify({open:[true,true,false],best:77,sound:false})")
    page.reload()
    assert page.evaluate("save.best===77 && save.open[1] && save.gold===0")
    page.evaluate("save.gold=1200;persist();title()")
    page.get_by_text("能力強化").tap()
    page.locator(".shop button").first.tap()
    page.locator(".shop button").nth(8).tap()
    page.reload()
    assert page.evaluate("save.gold===150 && save.perks[0]===1 && save.perks[8]===1")
    assert page.evaluate("""()=>{
      start();p.hp=0;update(.01)
      if(!revived||p.hp!==p.max/2)return false
      p.hp=0;update(.01);return mode==='end'
    }""")
    page.evaluate("shop()")
    page.get_by_text("全額返却",exact=False).tap()
    assert page.evaluate("save.gold===150 && save.perks[8]===1")
    page.get_by_role("button",name="返却する").tap()
    assert page.evaluate("save.gold===1200 && !save.perks.some(Boolean)")
    for i in range(3):
        page.evaluate("i=>{id=i;start();L[0]=5;L[required[i]]=2;lv=2;upgrade()}",i)
        page.wait_for_timeout(260)
        page.locator('.card').first.tap()
        assert page.evaluate("evolved && mode==='run'")
    assert page.evaluate("""()=>{
      start()
      for(let k=1;k<=5;k++){
        elite(k);let a=foes.at(-1);a.hp=0;update(.01)
        if(k===3){if(!a.returned||a.hp<=0)return false;a.hp=0;update(.01)}
      }
      if(chests.map(x=>x.tier).join()!=='0,0,1,2,3'||foes.filter(x=>x.small).length!==3)return false
      start()
      for(let i=0;i<200;i++)tally({})
      if(rank!==5||peak!==200||earned!==20)return false
      t+=3.1;update(.01)
      if(combo||rank)return false
      for(let i=0;i<4;i++){
        start();loot(i)
        if(L.reduce((a,b)=>a+b)-1!==[1,2,3,5][i]||earned!==[10,25,50,100][i])return false
      }
      start();L.fill(5);L[0]=8;loot(3)
      return earned===150 && opened===1
    }""")
    assert page.evaluate("evolved")
    assert page.evaluate("mode==='run' && earned===150")
    assert not errors,errors
    page.set_viewport_size(dict(width=390,height=844))
    assert page.evaluate("""()=>{
      id=0;start();save.bag=[];save.serial=1
      const random=Math.random
      try{
        for(let i=0;i<3;i++){
          let r=[.99,(i+.1)/3]
          Math.random=()=>r.shift()??.15
          loot(3,i===2)
        }
      }finally{Math.random=random}
      end(true)
      return save.bag.length===3&&save.bag.every(a=>a.grade===4&&a.stats.filter(Boolean).length===5)
    }""")
    page.get_by_text("装備確認",exact=False).tap()
    page.screenshot(path='/tmp/rs-item.png')
    def act(action):
        page.locator(f'[data-act="{action}"]').tap()
    act("equip")
    for n in [0,1]:
        page.locator(f'[data-slot="{n}"]').tap()
        page.locator('.bag button').first.tap()
        act('equip')
    page.reload()
    assert page.evaluate("""()=>{
      id=0;start();p.hp=10;heat=100;update(.01)
      return p.max>125&&p.hp>10&&gearStats[0]>0&&unique.size===3
    }""")
    page.evaluate("selectHero(1)")
    page.get_by_text("装備変更").tap()
    assert page.locator('.bag button').count()==0
    page.locator('[data-slot="1"]').tap()
    page.locator('.bag button').first.tap()
    assert page.locator('[data-act="sale"]').is_disabled()
    act("equip")
    assert page.evaluate('save.loadouts[1][1]===2')
    page.evaluate("selectHero(0)")
    page.get_by_text('装備変更').tap()
    page.locator('.bag button').first.tap()
    act("equip")
    page.locator('.bag button').first.tap()
    act("lock")
    assert page.locator('[data-act="sale"]').is_disabled()
    act("lock")
    gold=page.evaluate("save.gold")
    page.locator(".sheet summary").tap()
    act("sale")
    act("confirm")
    page.reload()
    assert page.evaluate("save.gold") == gold+150
    assert page.evaluate("save.bag.length===2")
    assert not errors,errors
    assert page.evaluate("""()=>{
      for(id=0;id<3;id++){
        start();spawn=10;enemy()
        const foe=foes[0]
        Object.assign(foe,{x:40,y:0,hp:5000,max:5000})
        cd[0]=5;update(.01);const before=foe.hp
        unique.add(id)
        swings=[10,5,6][id]-1
        relicStrike(foe,100)
        if(foe.hp!==before)return false
        swings++;relicStrike(foe,100)
        if(foe.hp>=before||(id===2&&!foe.poison))return false
      }
      id=0;title();return true
    }""")
    page.evaluate("save.loadouts[0]=[0,0,0];start();t=44.99;update(.02);Object.assign(p,{x:altar.x,y:altar.y});update(.01)")
    assert page.evaluate("mode==='pact' && altar!==null")
    page.screenshot(path='/tmp/rs-altar.png')
    before=page.evaluate("t")
    page.wait_for_timeout(120)
    assert page.evaluate("t")==before
    page.wait_for_timeout(260)
    page.locator('[data-pact="0"]').tap()
    assert page.evaluate("""()=>{
      if(p.max!==62||p.hp!==62||altar)return false
      grant(10);if(p.max!==75)return false
      const dummy={x:0,y:0,hp:100};hit(dummy,10)
      if(dummy.hp!==82)return false
      t=125;tickPacts();offerPacts()
      return !document.querySelector('[data-pact="0"]')
    }""")
    page.wait_for_timeout(260)
    page.locator('[data-pact="3"]').tap()
    assert page.evaluate("""()=>{
      const initial=earned;earn(10);if(earned-initial!==30)return false
      t=215;tickPacts();if(altar)return false
      start();earn(10);t=45;tickPacts();offerPacts();signPact(3);earn(10)
      if(earned!==40)return false
      start();t=45;tickPacts();offerPacts();signPact(1)
      t+=1;tickPacts();if(p.hp!==124)return false
      p.hp=1;t+=1;tickPacts();if(p.hp!==1)return false
      t=125;tickPacts();offerPacts();signPact(2)
      save.perks[8]=1;p.hp=0;update(.01)
      if(!secondLife||revived||p.hp!==p.max/2)return false
      p.hp=0;update(.01);if(!revived)return false
      p.hp=0;update(.01);if(mode!=='end')return false
      start();t=45;tickPacts();offerPacts();signPact(-1)
      if(altar||deals.size||secondLife||mode!=='run')return false
      t=125;tickPacts();t=170;tickPacts();return !altar
    }""")
    assert not errors,errors
    assert page.evaluate("""()=>{
      function sample(i){
        start();t=45;tickPacts();offerPacts();signPact(i)
        L[2]=1;drops.push({x:0,y:0,n:5});update(.01)
        return [cd[2],spawn,xp]
      }
      const [delay,wave,exp]=sample(-1)
      return sample(1)[0]===delay/2 && Math.abs(sample(3)[1]*1.5-wave)<.0001 && sample(2)[2]===exp*.7
    }""")
    page.evaluate("save.open=[true,true,true];selectHero(0)")
    page.locator('.pair').tap()
    assert page.locator('[data-ally="0"]').count()==0
    page.wait_for_timeout(500)
    page.screenshot(path="/tmp/rsp-pair.png")
    page.locator('[data-ally="1"]').tap()
    page.reload()
    page.locator('.gold').tap()
    assert "ウォルフ" in page.locator('.pair').inner_text()
    page.locator('.gold').tap()
    assert page.evaluate('ally.n===1')
    for leader in range(2):
        for partner in range(2):
            if leader==partner:continue
            assert page.evaluate("""([i,j])=>{
              id=i;save.partners[i]=j
              for(const grand of [false,true]){
                start();spawn=99;cd.fill(99);enemy()
                const foe=foes[0]
                Object.assign(foe,{x:88,y:0,hp:100000,max:100000,timer:20})
                for(let k=0;k<5;k++){
                  const hp=foe.hp/foe.max;ally.wait=0;update(.01)
                  if(ally.charge!==k+1||foe.hp/foe.max>=hp)return false
                  if(k===3){awake=.001;update(.01);if(ally.count||banner.partner!==undefined)return false}
                }
                awake=.001;ascended=grand;update(.01);draw()
                if(ally.count!==1||ally.charge!==0||banner.partner!==j||banner.label!==links[i+j]||banner.grand!==grand)return false
              }
              return true
            }""",[leader,partner])
    page.evaluate("cut=.6;mode='preview';draw()")
    page.screenshot(path="/tmp/rsp-link.png")
    page.evaluate('selectHero(0)')
    page.locator('.pair').tap()
    page.locator('[data-ally="-1"]').tap()
    page.locator('.gold').tap()
    assert page.evaluate('ally===null')
    assert page.evaluate("save.open[1]=false;save.partners[0]=1;start();ally===null")
    assert not errors,errors
    page.evaluate("localStorage.ravenSurvivors=JSON.stringify({best:456,wins:3,sound:false})")
    page.reload()
    assert page.evaluate('moon===0&&save.scores[0].wins===3&&save.scores[0].best===456')
    page.get_by_role("button",name="難易度",exact=False).first.tap()
    page.wait_for_timeout(550)
    page.screenshot(path="/tmp/rs-moons.png")
    assert page.locator('[data-moon="2"]').is_disabled()
    page.locator('[data-moon="1"]').tap()
    page.locator('.gold').tap()
    page.locator('.gold').tap()
    assert page.evaluate("""()=>{
      earn(10);if(earned!==15)return false
      hurt(20);if(p.hp!==98)return false
      enemy(2);const boss=foes.at(-1)
      if(boss.max!==54000*1.65)return false
      boss.timer=0;update(.01);draw()
      if(omens.length!==2)return false
      boss.hp=0;update(.01)
      return mode==='end'&&save.scores[1].wins===1&&save.scores[0].wins===3
    }""")
    page.get_by_text("難易度変更").tap()
    page.locator('[data-moon="2"]').tap()
    page.reload()
    assert page.evaluate("""()=>{
      if(moon!==2||!availableMoon(2))return false
      start();earn(10);if(earned!==20)return false
      t=60;tickMoon();draw()
      if(omens.length!==3)return false
      p.x=200;t=61.21;tickMoon()
      if(p.hp!==p.max)return false
      t=62.1;tickMoon();if(p.hp===p.max)return false
      start();enemy(1);foes[0].timer=0;update(.01)
      if(!foes[0].repeat||omens.length)return false
      const random=Math.random
      try{
        const values=[0,.4,.99]
        Math.random=()=>values.shift()??.2
        return findItem(3).grade===4
      }finally{Math.random=random}
    }""")
    assert not errors,errors
    page.evaluate('title()')
    page.get_by_text('戦場選択',exact=True).tap()
    page.locator('.hub button').nth(2).tap()
    page.get_by_text('育成',exact=True).tap()
    assert page.evaluate('''()=>{
      save.training[id].xp=300;training(0);training(-1,0)
      village.wood=5;town(0);start()
      if(runKind!==2||smithPrice()!==45)return false
      for(const boss of [3,1,4,2]){
        t=nextBoss+.1;screen("run");xp=0;update(.01);draw()
        if(foes.length!==1||foes[0].b!==boss)return false
        foes[0].hp=0;update(.01)
        if(boss!==2)resolveSoul(-1)
      }
      if(mode!=="end"||!save.challenges[2].wins)return false
      runKind=1;start();roundStep=5;t=75;update(.01)
      foes.find(e=>e.b).hp=0;update(.01);resolveSoul(-1)
      if(floorIndex!==1||mode!=="blessing")return false;menu.querySelector(".card").click()
      runKind=3;start();p.hp=10;heal(60);if(p.hp!==10)return false
      runKind=4;start();heat=100;update(.01);if(awake)return false
      runKind=5;start();if(p.max!==1||choices().includes(10))return false
      runKind=0;start();save.gold=50;p.hp=1;site={k:1,x:0,y:0};update(.01)
      document.querySelector('[data-cost="25"]').click()
      return mode==="run"&&p.hp===61&&save.gold===25
    }''')
    page.reload()
    assert page.evaluate('village.build[0]===1&&save.training.some(a=>a.rune===0)')
    assert not errors,errors
    page.evaluate('localStorage.ravenSurvivors=JSON.stringify({wins:2,best:99,sound:false})')
    page.reload()
    page.set_viewport_size(dict(width=320,height=640))
    page.get_by_text('♜ 戦績',exact=True).tap()
    assert '旧記録' in page.locator('main').inner_text()
    assert page.evaluate('''()=>{
      save.open.fill(true)
      for(let k=0;k<6;k++){
        runKind=k
        for(let m=0;m<3;m++)for(let h=0;h<3;h++){
          moon=m;id=h;start()
          t=k===2?45:310;kills=1000+m*3+h;peak=100
          sortie.boss=4;sortie.evade=2
          if(k===1){floorIndex=9;checkpointFloor()}
          end(k!==1);end(k!==1)
          const a=combineRecords(k,m,h)
          if(a.runs!==1||a.best.kills.v!==kills||a.totals.evade!==2)return false
        }
        if(combineRecords(k,-1,-1).runs!==9||combineRecords(k,1,-1).runs!==3||combineRecords(k,-1,1).runs!==3)return false
      }
      if(Object.keys(journal.badges).length!==24||journal.history.length!==20)return false
      const old=save.gold;start();t=320;end(false)
      if(old!==save.gold||!menu.innerText.includes("NEW RECORD"))return false
      runKind=1;start();floorIndex=10;checkpointFloor();title()
      return combineRecords(1,-1,-1).runs===9
    }''')
    page.reload()
    assert page.evaluate('journal.history.length===20&&combineRecords(1,-1,-1).best.floor.v===11')
    page.get_by_text('♜ 戦績',exact=True).tap()
    page.evaluate('save.training[0].xp=1000;save.open[2]=true;title()')
    gold=page.evaluate('save.gold')
    page.get_by_text('🏆 トロフィー 28/32',exact=True).tap()
    assert page.locator('.trophies .won').count()==28
    assert page.locator('.trophies details').count()==24
    assert '最高 第11層' in page.locator('.trophies').inner_text()
    assert '最速 45秒' in page.locator('.trophies').inner_text()
    page.locator('.trophies summary').last.tap()
    assert page.locator('.trophies details').last.evaluate('el=>el.open')
    assert page.evaluate('save.gold')==gold
    page.get_by_role('button',name='戻る',exact=True).tap()
    page.get_by_text('♜ 戦績',exact=True).tap()
    page.get_by_label('次の戦場').tap()
    page.get_by_label('難易度',exact=True).select_option('1')
    page.get_by_label('主人公',exact=True).select_option('2')
    assert page.evaluate('menu.scrollWidth<=menu.clientWidth')
    page.get_by_text('この戦場に挑戦').tap()
    assert page.evaluate('runKind===1&&moon===1&&id===2')
    assert not errors,errors
    page.evaluate('''()=>{
      id=0;save.gold=200;save.open.fill(true);save.loadouts=[[1,0,0],[0,0,0],[0,0,0]]
      save.bag=Array.from({length:105},(_,j)=>({uid:j+1,type:0,set:0,grade:j===4?4:1,stats:[6,6,0,0,0,0,0,0],locked:j===2}))
      save.serial=106;village.build[0]=0;armory()
    }''')
    assert page.locator('.bag button').count()==105
    for width in (320,390,430,1280):
        page.set_viewport_size(dict(width=width,height=700))
        assert page.evaluate('menu.scrollWidth<=menu.clientWidth')
    page.set_viewport_size(dict(width=320,height=680))
    act('filter')
    page.locator('[data-filter=grade]').select_option('4')
    assert page.locator('.bag button').count()==1
    act('reset')
    page.locator('[data-item="2"]').tap()
    page.locator('.sheet [data-act=forge]').tap()
    assert page.evaluate('''()=>{
      const up=()=>document.querySelector('[data-smith=up]').click()
      up();up()
      return save.gold===150&&save.bag[1].plus===1
    }''')
    page.wait_for_timeout(420)
    page.locator('[data-tab="1"]').tap()
    assert page.locator('[data-choice="1"],[data-choice="3"]').count()==0
    page.locator('[data-choice="4"]').tap()
    page.locator('[data-smith=confirmFuse]').tap()
    assert page.evaluate('save.bag.length===104&&save.bag[1].grade===2')
    page.wait_for_timeout(420)
    page.locator('[data-tab="2"]').tap()
    page.locator('[data-choice="1"]').tap()
    page.locator('[data-smith=roll]').tap()
    assert page.evaluate('save.gold===120&&save.bag[1].stats[1]===0')
    page.evaluate('save.gold=0;renderBag()')
    page.locator('[data-tab="0"]').tap()
    assert page.locator('[data-smith=up]').is_disabled()
    act('bag')
    act('list')
    act('bulk')
    act('pick')
    act('sale')
    act('confirm')
    page.reload()
    assert page.evaluate('save.bag.map(x=>x.uid).join()==="1,3,5"')
    page.evaluate('town()')
    page.get_by_text('鍛冶屋を利用',exact=False).tap()
    page.get_by_text('レイブン',exact=True).tap()
    assert page.evaluate('inventory.fromTown&&inventory.forge')
    act('back')
    assert page.locator('h2').inner_text()=='月影の村'
    assert not errors,errors
    assert page.evaluate('''()=>{
      id=0;runKind=0;moon=0;start();L.fill(5);L[0]=8
      p.hp=p.max-60;xp=100;const drag=stick={u:1,v:0}
      upgrade();if(mode!=="run"||p.hp!==p.max-20||stick!==drag)return false
      upgrade();const gold=earned;upgrade();if(earned!==gold+10)return false
      L[7]=4;upgrade();if(L[7]!==5||mode!=="run")return false
      L[7]=L[8]=4;upgrade();if(menu.querySelectorAll(".card").length!==2)return false
      start();upgrade();if(menu.querySelectorAll(".card").length!==3)return false
      start();L[0]=6;L[7]=2;stick=drag;loot(1);loot(3)
      if(stick!==drag||!evolved||mode!=="run"||opened!==2)return false
      runKind=3;start();L.fill(5);L[0]=8;p.hp=3;upgrade()
      if(earned!==5||p.hp!==3)return false
      runKind=1;start();inv=99999
      for(let j=0;j<20;j++){
        t=roundAt+75;advanceStages()
        const targets=foes.filter(e=>e.b)
        if(targets.length!==(j%10===8?2:1))return false
        targets.forEach(e=>e.hp=0);update(.01);draw()
        if(mode!=="absorb"||soul.pending.length!==targets.length)return false
        for(const e of targets)resolveSoul(-1)
        if(mode!=="blessing"||floorIndex!==j+1||menu.querySelectorAll("[data-gift]").length!==3)return false
        menu.querySelector("[data-gift]").click()
      }
      return true
    }''')
    assert not errors,errors
    page.evaluate('''()=>{
      delete journal.shortFloors
      save.challenges[1].best=4242
      persist()
    }''')
    page.reload()
    assert page.evaluate('journal.shortFloors.score.best===4242&&combineRecords(1,-1,-1).runs===0&&save.challenges[1].best===0')
    # Chain blasts also kill enemies that resolveDeaths() has already passed.
    for victim in ["boss", "minion", "undying"]:
        for first in [True, False]:
            result=page.evaluate('''([victim,first])=>{
              const random=Math.random
              save.sound=false;id=0;moon=0;runKind=RUN.CORRIDOR;start()
              inv=99;gifts.add(GIFT.CHAIN_BLAST);t=80;stage=1
              spawn=nextElite=nextWave=roundAt=1e9;nextSite=nextRite=9;altar=site=null;foes=[];cd.fill(99)
              const add={boss:()=>enemy(BOSS.MORGLAN),minion:()=>enemy(),undying:()=>elite(ELITE.UNDYING)}[victim]
              if(first)add();enemy();const bomb=foes.at(-1);if(!first)add()
              const target=foes.find(e=>e!==bomb)
              Object.assign(target,{x:p.x+200,y:p.y,hp:1,timer:9,rage:true,finalPhase:true})
              Object.assign(bomb,{x:p.x+230,y:p.y,hp:0})
              const before=kills,dropsBefore=drops.length
              Math.random=()=>.01
              try{update(1/60)}finally{Math.random=random}
              const result=[kills-before,sortie.boss,drops.length-dropsBefore,foes.includes(target)]
              for(let i=0;i<300&&mode==="run";i++){inv=99;update(1/60)}
              return [...result,mode]
            }''',[victim,first])
            expected={"boss":[2,1,2,False,"absorb"],"minion":[2,0,2,False,"run"],"undying":[1,0,1,True,"run"]}[victim]
            assert result==expected,(victim,first,result)
    # The trailing health bar follows battle time, not the number of frames drawn.
    trails=page.evaluate('''()=>{
      const plain=bar
      const trail=(draws)=>{
        save.sound=false;id=0;moon=0;runKind=0;start();foes=[];enemy(BOSS.WOLF);elite(ELITE.UNDYING)
        inv=99;spawn=nextElite=nextWave=1e9;cd.fill(99)
        for(const e of foes)Object.assign(e,{x:p.x+150,y:p.y,hp:e.max*.1,timer:9,rage:true,finalPhase:true})
        let widths
        bar=(x,y,w,h,q,color)=>{if(color==="#e4b36e")widths.push(q);plain(x,y,w,h,q,color)}
        const paint=()=>{for(let i=0;i<draws;i++){widths=[];draw()}return widths}
        paint();for(let i=0;i<30;i++){update(1/60);paint()}
        const moving=paint();pauseGame();for(let i=0;i<30;i++)paint()
        return [moving,paint()]
      }
      try{return [trail(1),trail(5)]}finally{bar=plain}
    }''')
    assert trails[0]==trails[1] and trails[0][0]==trails[0][1],trails
    assert len(trails[0][0])==2 and all(abs(q-.64)<.001 for q in trails[0][0]),trails
    page.evaluate("save.sound=true;persist();title()")
    sound=page.locator("#sound")
    assert sound.inner_text()=="音ON" and sound.get_attribute("aria-pressed")=="true"
    width=sound.bounding_box()["width"]
    sound.tap()
    page.reload()
    assert sound.inner_text()=="音OFF" and sound.get_attribute("aria-pressed")=="false"
    assert sound.bounding_box()["width"]==width
    for w,h in [(320,640),(390,844),(430,932),(1280,800),(844,390)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate("resize();save.open.fill(true);title()")
        for action in ["title()", "moonMenu()", "routes()", "shop()", "town()", "trophyPage()", "journalPage()", "selectHero(1)", "soulGallery()", "selectHero(1);choosePartner()", "training()", "armory()", "start();pauseGame()", "end(false)"]:
            page.evaluate(action)
            assert page.evaluate("menu.scrollWidth<=menu.clientWidth+1"), (w,action)
            if action=="soulGallery()":
                assert page.locator('.soul-scroll').evaluate('el=>el.clientHeight>0 && el.scrollWidth<=el.clientWidth')
            if action=="trophyPage()":
                assert page.locator('.trophy-list').evaluate('el=>el.clientHeight>0 && el.scrollWidth<=el.clientWidth')
            assert sound.inner_text()=="音OFF"
        page.evaluate("title()")
        assert page.evaluate('document.querySelector(".topnav").getBoundingClientRect().right<=document.querySelector("#sound").getBoundingClientRect().left')
    assert not errors,errors
    b.close()
