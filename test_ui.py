"""Layout and interaction checks for the HUD, menus and settings. Independent of test.py.

Without arguments every part runs, each in its own process. Name parts to run only those:
python test_ui.py 390x844 844x390
"""
from pathlib import Path
import subprocess
import sys
from playwright.sync_api import sync_playwright

SIZES = [(390, 844), (844, 390), (667, 375), (320, 640), (1280, 800), (1280, 600), (852, 310)]
# Battlefield dimensions before the HUD got its own scale. They drive spawning.
FIELD = {
    (390, 844): (390, 844),
    (844, 390): (1147, 530),
    (667, 375): (943, 530),
    (320, 640): (390, 780),
    (1280, 800): (883, 552),
    (1280, 600): (1131, 530),
    # iPhone 15 Pro, Safari with its toolbar, measured on the simulator.
    (852, 310): (1457, 530),
}

# Records every HUD label as a box in HUD coordinates while drawing one frame.
PROBE = """()=>{
  window.probe=()=>{
    const real=hudText,out=[]
    hudText=(s,x,y,size,col,max)=>{
      real(s,x,y,size,col,max)
      const px=parseFloat(g.font.match(/([\\d.]+)px/)[1])
      const m=g.getTransform(),k=U*hud.d
      const width=Math.min(g.measureText(s).width,max??Infinity)
      // Undo the HUD transform: cut-ins translate the canvas before writing.
      const ox=(m.e/k)-hud.x,oy=(m.f/k)-hud.y
      out.push({s:String(s),l:ox+x-width/2,r:ox+x+width/2,t:oy+y-px*.8,b:oy+y+px*.12,px:px*U})
    }
    try{draw()}finally{hudText=real}
    return out
  }
  window.clashes=list=>{
    const bad=[]
    list.forEach((a,i)=>{
      if(a.l<-1||a.r>hud.w+1||a.t<-1||a.b>hud.h+1)bad.push(['outside',a.s])
      for(const b of list.slice(i+1))
        if(a.l<b.r-1&&b.l<a.r-1&&a.t<b.b-1&&b.t<a.b-1)bad.push([a.s,b.s])
    })
    return bad
  }
  // Busy but reachable states, with the longest labels.
  window.scene=(kind,hero)=>{
    save.partners[0]=1;id=hero;moon=2;runKind=kind;start()
    L[0]=8;L[1]=5;L[2]=5;L[3]=5;lv=38;kills=2345;save.gold=123456
    combo=240;rank=5;lastKill=t;notice=0;cut=0;heat=99;p.hp=88
    if(kind!==WAR){deals.add(0);deals.add(1)}
    setSoulForm([1,3]);soul.corruption=88
    foes=[];if(kind===1)floorIndex=8
    enemy(1);enemy(3)
    for(const e of foes)Object.assign(e,{x:p.x+60,y:p.y})
    cut=0;notice=0;grid=new Map()
    rewardNote('武器進化　月蝕刀・水鏡',true)
  }
}"""

PARTS = [f"{w}x{h}" for w, h in SIZES] + ["safety", "menus", "settings"]
if len(sys.argv) != 2:
    jobs = [(n, subprocess.Popen([sys.executable, __file__, n])) for n in sys.argv[1:] or PARTS]
    failed = [n for n, job in jobs if job.wait()]
    sys.exit("failed: " + ", ".join(failed) if failed else print("ui ok"))
part = sys.argv[1]
assert part in PARTS, part

with sync_playwright() as pw:
    b = pw.chromium.launch()

    def fresh(w=390, h=844, touch=True):
        page = b.new_page(viewport=dict(width=w, height=h), has_touch=touch)
        page.errors = []
        page.on("pageerror", lambda e: page.errors.append(e.stack))
        page.goto(Path("index.html").resolve().as_uri())
        page.evaluate("save.sound=false;save.wins=1;save.open.fill(true);persist()")
        page.evaluate(PROBE)
        return page

    problems = []
    for w, h in SIZES:
        if part != f"{w}x{h}":
            continue
        page = fresh(w, h)
        assert page.evaluate("[Math.round(W),Math.round(H)]") == list(FIELD[w, h]), (w, h)
        sizes = page.evaluate("""()=>{
          scene(0,0);const at=v=>{save.settings.large=v;return probe().map(a=>a.px)}
          const a=at(false),b=at(true);save.settings.large=false;mode='pause';return b.every((v,i)=>v>a[i]*1.1)
        }""")
        assert sizes, (w, h, "large text is not larger")
        for inset in ("", "0 59px 21px 59px" if w > h else "59px 0 34px 0"):
            page.evaluate("v=>{$('#insets').style.padding=v;resize();measureCommand()}", inset)
            for large in (False, True):
                page.evaluate("v=>{save.settings.large=v}", large)
                for kind, hero in [(0, 0), (1, 2), (6, 0), (6, 2)]:
                    for state in ("quiet", "awake", "banner", "notice", "cutin", "glory", "guide"):
                        if (state == "glory" and kind != 6) or (state == "guide" and kind != 0):
                            continue
                        result = page.evaluate(
                            """([kind,hero,state])=>{
                              scene(kind,hero)
                              measureCommand()
                              if(state!=='quiet'){awake=12;awakeKills=37}
                              if(state==='banner'){spectacle(1,'魔角覚醒',true);sparks=[];cut=.5}
                              if(state==='notice'){notice=1;msg='アイン・ウォルフ　魔角覚醒'}
                              if(state==='cutin')soul.cutin=1
                              if(state==='glory')war.glory=t+1
                              guide=state==='guide'?{step:2,since:t}:null
                              const list=probe()
                              // Tall banners and notices cover side panels on purpose.
                              const over=!hud.compact&&(state==='banner'||state==='notice')?(state==='banner'?2:1):0
                              const base=list.slice(0,list.length-over)
                              const cy=(innerHeight/U)/2-hud.y,cx=(innerWidth/U)/2-hud.x
                              const hit=list.filter(a=>a.l<cx+24*S/U&&a.r>cx-24*S/U&&a.t<cy+26*S/U&&a.b>cy-46*S/U).map(a=>a.s)
                              mode='pause'
                              return {bad:[...clashes(base),...clashes(list.slice(list.length-over))],hit,min:Math.min(...list.map(a=>a.px))}
                            }""",
                            [kind, hero, state],
                        )
                        where = (w, h, inset, large, kind, hero, state)
                        floor = 11.9 if w != 667 else 11.5
                        if result["bad"] or result["hit"] or result["min"] < floor:
                            problems.append((where, result))
        assert not page.errors, page.errors
        page.close()

    def touch(session, kind, *points):
        session.send(
            "Input.dispatchTouchEvent",
            dict(type=kind, touchPoints=[dict(id=i, x=x, y=y) for i, x, y in points]),
        )

    if part == "safety":
        page = fresh()
        # Quitting and refunding change nothing until confirmed.
        page.evaluate("save.gold=500;shop();buy(0);buy(1)")
        page.get_by_text("全額返却").tap()
        assert page.evaluate("mode==='shop' && save.gold===400 && save.perks[0]===1")
        page.get_by_role("button", name="やめる").tap()
        assert page.evaluate("save.perks[0]===1 && !!document.querySelector('.shop b')")
        page.get_by_text("全額返却").tap()
        page.get_by_role("button", name="返却する").tap()
        assert page.evaluate("save.gold===500 && !save.perks.some(Boolean)")
        assert page.get_by_text("全額返却").is_disabled()
        page.evaluate("id=0;runKind=0;start();spawn=99;cd.fill(99);t=5;pauseGame()")
        page.get_by_text("タイトルへ戻る").tap()
        assert page.evaluate("mode==='pause' && t===5")
        # Observe from inside the page: the clock is held, without protection.
        page.evaluate("""()=>{
          const real=resume
          resume=()=>{real();const at=performance.now(),before=t,wait=()=>{
            if(t===before)return requestAnimationFrame(wait)
            window.held=[performance.now()-at,graceUntil]
          };wait()}
        }""")
        page.get_by_role("button", name="戦闘に戻る").tap()
        assert page.evaluate("mode") == "run"
        page.wait_for_function("window.held")
        held = page.evaluate("held")
        assert held[0] >= 590 and held[1] == 0, held
        page.wait_for_function("t>5.1")
        page.evaluate("pauseGame();confirmQuit()")
        page.get_by_role("button", name="中断してタイトルへ").tap()
        assert page.evaluate("mode==='title' && journal.history.length===0")
        # Protection after a choice: works, ends, and never leaks into the next run.
        assert page.evaluate("""()=>{
          start();spawn=99;cd.fill(99);t=200;guardAt=0
          enemy();Object.assign(foes[0],{x:0,y:0,hp:1e6,max:1e6,timer:99})
          rejoin()
          const hp=p.hp;fx=[];for(let i=0;i<30;i++)update(1/60)
          if(p.hp!==hp||guardAt||inv>0||fx.some(f=>f.txt==='鉄壁'))return 'hit during grace'
          guardAt=Infinity;for(let i=0;i<30;i++)update(1/60)
          if(p.hp>=hp)return 'no hit after grace'
          graceUntil=999;start()
          return graceUntil
        }""") == 0
        # A real tap right after a card appears is ignored, a later one counts.
        early = page.evaluate("""()=>{
          start();spawn=99;cd.fill(99);upgrade();xp=0
          const r=menu.querySelector('.card').getBoundingClientRect()
          return [r.x+r.width/2,r.y+r.height/2]
        }""")
        page.evaluate("openedAt=performance.now()+2000")
        page.touchscreen.tap(*early)
        assert page.evaluate("mode") == "up"
        page.keyboard.press("1")
        assert page.evaluate("mode") == "up"
        page.evaluate("openedAt=0")
        page.touchscreen.tap(*early)
        assert page.evaluate("mode") == "run"
        # The guard looks at when the finger went down, not when it was lifted.
        session = page.context.new_cdp_session(page)
        page.evaluate("start();spawn=99;cd.fill(99);upgrade();xp=0;openedAt=performance.now()")
        touch(session, "touchStart", (0, *early))
        page.wait_for_timeout(400)
        touch(session, "touchEnd")
        page.wait_for_timeout(50)
        assert page.evaluate("mode") == "up"
        page.touchscreen.tap(*early)
        assert page.evaluate("mode") == "run"
        # Two fingers: the second dodges, the first keeps steering, any lift order.
        session = page.context.new_cdp_session(page)
        for first_up in (0, 1):
            page.evaluate("id=0;start();spawn=99;cd.fill(99)")
            touch(session, "touchStart", (0, 120, 600))
            touch(session, "touchMove", (0, 160, 600))
            page.wait_for_function("p.x>5")
            touch(session, "touchStart", (0, 160, 600), (1, 300, 500))
            assert page.evaluate("dashReady>t && Math.abs(dashAngle)<.01 && stick!==null")
            x = page.evaluate("p.x")
            # touchEnd names the finger that is lifted.
            touch(session, "touchEnd", (0, 160, 600) if first_up == 0 else (1, 300, 500))
            page.wait_for_timeout(120)
            assert page.evaluate("p.x") > x
            assert page.evaluate("stick===null") == (first_up == 0)
            touch(session, "touchEnd")
            assert page.evaluate("stick===null")
        assert not page.errors, page.errors
        page.close()

    if part == "menus":
        page = fresh(844, 390)
        page.evaluate("save.gold=99999;shop();menu.scrollTop=250")
        page.locator(".shop button").nth(7).focus()
        for _ in range(5):
            page.keyboard.press("Enter")
        # The fifth purchase disables the button: focus moves on, scroll stays.
        assert page.evaluate("save.perks[7]===5 && menu.scrollTop===250")
        assert page.evaluate("document.activeElement===menu.querySelectorAll('button')[8]")
        # Holding Enter buys once.
        page.evaluate("save.perks.fill(0);shop()")
        page.locator(".shop button").first.focus()
        for _ in range(8):
            page.keyboard.down("Enter")
        page.keyboard.up("Enter")
        assert page.evaluate("save.perks.join()") == "1,0,0,0,0,0,0,0,0"
        page.evaluate("village.wood=99;town();document.querySelectorAll('details')[1].open=true;menu.scrollTop=120;town(0)")
        assert page.evaluate("village.build[0]===1 && document.querySelectorAll('details')[1].open && menu.scrollTop===120")
        page.evaluate("id=0;save.training[0].xp=300;training();menu.scrollTop=90;training(0)")
        assert page.evaluate("save.training[0].levels[0]===1 && menu.scrollTop===90")
        # Keyboard: Escape toggles once per press, digits pick one card.
        page.evaluate("runKind=6;start()")
        page.keyboard.press("Escape")
        assert page.evaluate("mode") == "pause"
        page.keyboard.press("Escape")
        assert page.evaluate("mode") == "run"
        page.keyboard.down("Escape")
        for _ in range(3):
            page.keyboard.down("Escape")
        page.keyboard.up("Escape")
        assert page.evaluate("mode") == "pause"
        page.evaluate("confirmQuit()")
        page.keyboard.press("Escape")
        assert page.evaluate("mode==='pause' && menu.innerText.includes('再開')")
        page.evaluate("screen('run');xp=999;L[0]=5;upgrade();openedAt=0;xp=0")
        assert page.locator(".cards .card").count() == 3
        page.keyboard.press("2")
        assert page.evaluate("mode==='run' && war.formation===0 && L.reduce((a,b)=>a+b)===6")
        # Space after touching the sound button dodges without toggling sound.
        page.evaluate("runKind=0;start();spawn=99")
        page.locator("#sound").click()
        sound = page.evaluate("save.sound")
        page.keyboard.press("Space")
        assert page.evaluate("save.sound") == sound and page.evaluate("dashReady>0")
        # The same after touching it while paused and resuming with Escape.
        page.evaluate("start();spawn=99;pauseGame()")
        page.locator("#sound").click()
        sound = page.evaluate("save.sound")
        page.keyboard.press("Escape")
        page.keyboard.press("Space")
        assert page.evaluate("save.sound") == sound and page.evaluate("mode==='run' && dashReady>0")
        page.evaluate("save.sound=false;syncMusic()")
        # Upgrade cards say what changes and which ones lead to the evolution.
        assert page.evaluate("""()=>{
          start();L[0]=6;L[7]=1
          return upgradeTag(0)==='' && upgradeTag(7).includes('進化') && !upgradeTag(7).includes('NEW') &&
            upgradeTag(9).includes('NEW') && gainText(7)==='全攻撃 +15% → +30%' && gainText(11)==='被ダメージ −0 → −1'
        }""")
        # The last hero is offered first, unless no longer available.
        page.evaluate("id=1;start();title()")
        page.reload()
        page.evaluate(PROBE)
        page.get_by_text("戦闘開始").tap()
        assert page.locator("h2").inner_text() == "アイン・ウォルフ"
        page.locator("[data-nav=home]").tap()
        assert page.evaluate("mode") == "title"
        page.get_by_text("戦場選択", exact=True).tap()
        assert "難易度" in page.locator(".hub").inner_text()
        page.get_by_role("button", name="ボスラッシュ").tap()
        page.get_by_text("装備変更").tap()
        page.locator('[data-act="back"]').tap()
        page.get_by_role("button", name="戻る", exact=True).tap()
        assert "戦場を選択" in page.locator("h2").inner_text()
        page.evaluate("save.open=[true,false,false];prepare(0,'title')")
        assert page.locator("h2").inner_text() == "レイブン"
        assert not page.errors, page.errors
        page.close()

    if part == "settings":
        page = fresh()
        # Before any sortie there is no hero to draw: the title must keep animating.
        page.reload()
        frames = "()=>new Promise(r=>{let n=0;const real=draw;draw=()=>{real();if(++n===5){draw=real;r(true)}}})"
        page.get_by_text("設定", exact=False).last.tap()
        assert page.evaluate(frames)
        for key, value in [("bgm", 0), ("sfx", 3), ("shake", "false"), ("numbers", "false"), ("large", "true")]:
            page.locator(f'[data-set="{key}"][data-value="{value}"]').tap()
            assert page.locator(f'[data-set="{key}"][data-value="{value}"]').get_attribute("aria-pressed") == "true"
        page.evaluate("save.gold=10;shop();confirmRefund()")
        assert page.evaluate(frames)
        page.reload()
        assert page.evaluate("JSON.stringify(save.settings)") == '{"bgm":0,"sfx":3,"shake":false,"numbers":false,"large":true}'
        page.evaluate("id=0;runKind=0;start();pauseGame();settingsPage()")
        page.get_by_role("button", name="戻る", exact=True).tap()
        assert page.evaluate("mode==='pause' && menu.innerText.includes('再開')")
        # Volumes reach the music element and the effects, started by a real tap.
        page.evaluate("save.sound=true;save.settings.bgm=3;save.settings.sfx=1;applyVolume();title()")
        page.get_by_text("戦闘開始").tap()
        page.locator(".gold").tap()
        page.wait_for_function("music.currentTime>0 && !music.paused && audio.state==='running'")
        assert page.evaluate("Math.abs(music.volume-.48)<1e-6 && effectsGain.gain.value===.5")
        # Music off keeps the effects, and comes back from the settings page.
        page.evaluate("pauseGame();settingsPage()")
        page.locator('[data-set="bgm"][data-value="0"]').tap()
        page.evaluate("pauseScreen();resume()")
        assert page.evaluate("mode==='run' && music.paused && save.sound")
        page.evaluate("pauseGame();settingsPage()")
        page.locator('[data-set="bgm"][data-value="2"]').tap()
        page.evaluate("pauseScreen();resume()")
        page.wait_for_function("!music.paused && Math.abs(music.volume-.32)<1e-6")
        phone = b.new_page(user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X)")
        phone.goto(Path("index.html").resolve().as_uri())
        phone.evaluate("settingsPage()")
        assert phone.locator('[data-set="bgm"]').all_inner_texts() == ["切", "入"]
        assert phone.locator('[data-set="bgm"][aria-pressed="true"]').inner_text() == "入"
        phone.close()
        # An old save without the new fields, then a partial one from the future.
        page.evaluate("localStorage.ravenSurvivors=JSON.stringify({best:77,sound:false,open:[true,true,false]})")
        page.reload()
        assert page.evaluate("save.settings.bgm===2 && save.settings.shake===null && shakeOn() && lastHero()===0")
        assert page.evaluate("runKind=0;start();guide===null")
        page.evaluate("localStorage.ravenSurvivors=JSON.stringify({settings:{large:true}})")
        page.reload()
        assert page.evaluate("save.settings.large && save.settings.sfx===2")
        # Damaged values fall back instead of breaking the title.
        for bad in ('{"bgm":9,"sfx":null}', '{"bgm":null,"sfx":"x","large":3,"shake":"y"}', "null", '"text"'):
            page.evaluate("v=>{localStorage.ravenSurvivors='{\"settings\":'+v+'}'}", bad)
            page.reload()
            assert page.evaluate("mode==='title' && save.settings.bgm===2 && save.settings.sfx===2 && save.settings.shake===null && save.settings.large===false"), bad
        # Playing another mode first must not use up the guide.
        page.evaluate("localStorage.clear()")
        page.reload()
        page.evaluate("save.sound=false;runKind=2;start();kills=5;end(false);title()")
        page.reload()
        assert page.evaluate("save.best===5 && (runKind=0,start(),guide!==null)")
        # The remaining switches change what is drawn.
        assert page.evaluate("""()=>{
          start();spawn=99;guide=null
          const count=on=>{save.settings.numbers=on;fx=[];effect(p,'#fff',5,null,777);let n=0;const real=text;text=(s,...a)=>{if(s===777)n++;real(s,...a)};draw();text=real;return n}
          const shift=on=>{save.settings.shake=on;shake=.2;t=.01;const xs=[],real=g.translate;g.translate=function(x,y){xs.push(x);return real.call(g,x,y)};draw();delete g.translate;return xs[0]!==W/2-p.x}
          return count(true)===1 && count(false)===0 && shift(true) && !shift(false)
        }""")
        page.evaluate("localStorage.ravenSurvivors=JSON.stringify({settings:{large:true}})")
        page.reload()
        # The guide shows once, advances by doing, and can be asked for again.
        assert page.evaluate("""()=>{
          save.sound=false;runKind=0;id=0;start();spawn=99;inv=999;nextElite=999
          if(!guide)return 'no guide'
          p.x=100;t=2.1;update(.01);if(guide.step!==1)return 'move'
          xp=1;t=4.3;update(.01);if(guide.step!==2)return 'collect'
          t=6;dash(1,0);update(.01);t=6.5;update(.01);if(guide||save.guided!==true)return 'dodge'
          start();if(guide)return 'twice'
          save.guided='again';start();if(!guide)return 'again'
          for(let i=0;i<3;i++){t+=15.1;if(t>40&&altar)altar=null;nextSite=3;nextRite=3;update(.01)}
          return guide===null && save.guided===true
        }""") is True
        page.set_viewport_size(dict(width=852, height=310))
        for hero in range(3):
            page.evaluate("i=>{save.open.fill(true);save.wins=1;prepare(6,'routes');selectHero(i)}", hero)
            assert page.evaluate("menu.scrollHeight<=menu.clientHeight+1"), ("select needs scrolling", hero)
        for w, h in SIZES:
            page.set_viewport_size(dict(width=w, height=h))
            for action in ("title()", "title();settingsPage()", "start();pauseGame();settingsPage()", "shop();confirmRefund()", "start();pauseGame();confirmQuit()"):
                page.evaluate("()=>{" + action + "}")
                assert page.evaluate("menu.scrollWidth<=menu.clientWidth+1"), (w, h, action)
                small = page.evaluate("[...menu.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.width<44||r.height<43.5}).map(b=>b.innerText)")
                assert not small, (w, h, action, small)
        assert not page.errors, page.errors
        page.close()

    b.close()
for item in problems[:12]:
    print(*item)
assert not problems, f"{len(problems)} layout problems"
