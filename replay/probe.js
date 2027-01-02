// Loaded by run.py before the page's own script. Fixes the clock and the random
// numbers, hashes what the game draws, plays, shows, saves and remembers, and plays it.
(() => {
  let seed = 42,
    now = 1000;
  const channels = { draw: 0, sound: 0, page: 0, save: 0, random: 0, state: 0 };
  const note = (channel, text) => {
    let h = channels[channel];
    for (let i = 0; i < text.length; i++)
      h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
    channels[channel] = Math.imul(h ^ 10, 16777619) >>> 0;
  };
  Math.random = () => {
    channels.random++;
    return ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  };
  performance.now = () => now;
  Date.now = () => 1.8e12;
  window.requestAnimationFrame = () => 0;
  // Emulated phones send a stray resize at a random moment. setup() resizes instead.
  addEventListener("resize", (e) => e.stopImmediatePropagation(), true);

  // Canvases and gradients are numbered as they first appear, images told by content.
  const ids = new WeakMap();
  let made = 0;
  const label = (v) => {
    if (v === null || typeof v !== "object") return String(v);
    if (v instanceof HTMLImageElement)
      return "image" + v.src.length + v.src.slice(-60);
    if (!ids.has(v)) ids.set(v, "#" + made++);
    const size = v instanceof HTMLCanvasElement ? v.width + "x" + v.height : "";
    return ids.get(v) + size;
  };
  const record = (type, owner) => {
    for (const key of Object.getOwnPropertyNames(type)) {
      const d = Object.getOwnPropertyDescriptor(type, key);
      if (typeof d.value === "function" && key !== "constructor")
        type[key] = function (...args) {
          const out = d.value.apply(this, args);
          const made = out && typeof out === "object" ? label(out) : "";
          note("draw", owner(this) + key + args.map(label).join() + made);
          return out;
        };
      else if (d.set)
        Object.defineProperty(type, key, {
          ...d,
          set(v) {
            note("draw", owner(this) + key + "=" + label(v));
            d.set.call(this, v);
          },
        });
    }
  };
  record(CanvasRenderingContext2D.prototype, (g) => label(g.canvas));
  record(CanvasGradient.prototype, label);

  // Sounds end after a second of game time, as the game allows only 16 at once.
  const playing = [];
  const node = () => ({
    gain: {}, threshold: {}, ratio: {}, playbackRate: {},
    connect(to) { return (this.to = to); },
    stop() { note("sound", "stop"); },
    start(at) {
      const path = [];
      for (let n = this.to; n; n = n.to) path.push(n.gain?.value, n.threshold?.value, n.ratio?.value);
      note("sound", ["start", at, this.buffer.bytes, this.playbackRate.value, ...path].join());
      playing.push({ until: at * 1000 + 1000, node: this });
    },
  });
  window.AudioContext = class {
    state = "running";
    get currentTime() { return now / 1000; }
    createGain = node;
    createBufferSource = node;
    createDynamicsCompressor = node;
    decodeAudioData = async (buffer) => ({ bytes: buffer.byteLength });
  };
  const Media = HTMLMediaElement.prototype;
  Media.play = async function () { note("sound", "music " + this.volume); };
  Media.pause = () => note("sound", "silence");
  Object.defineProperty(Media, "currentTime", { get: () => 0, set: (v) => note("sound", "seek " + v) });

  const tick = (seconds) => {
    now += seconds * 1000;
    for (let i = playing.length - 1; i >= 0; i--)
      if (playing[i].until <= now) playing.splice(i, 1)[0].node.onended?.();
  };
  // Objects may refer to each other: write each once, then only its number.
  const describe = (root) => {
    const seen = new Map();
    const write = (v) => {
      if (typeof v === "function") return "";
      if (v === null || typeof v !== "object") return String(v);
      if (seen.has(v)) return "@" + seen.get(v);
      seen.set(v, seen.size);
      if (v instanceof Set || v instanceof Map) v = [...v];
      const keys = Array.isArray(v) ? [...v.keys()] : Object.keys(v).sort();
      return "{" + keys.map((k) => k + ":" + write(v[k])).join() + "}";
    };
    return write(root);
  };
  const notePage = () => {
    for (const el of document.body.children)
      if (!el.matches("script, style, canvas")) note("page", el.outerHTML + el.scrollTop);
  };

  const trail = [];
  // Whatever can influence the game later belongs here, even if nothing shows yet.
  const mark = (at) => {
    notePage();
    note("save", localStorage.ravenSurvivors ?? "");
    note("state", describe({
      save, mode, id, moon, runKind, floorIndex, nextBoss, p, t, face, inv, stage, spawn, swings,
      foes, zones, bolts, drops, feathers, fx, sparks, chests, corpses, leaders, omens, site, altar,
      L, cd, xp, lv, evolved, gifts, deals, unique, gearStats, setCount, found, soul, ally, judgment,
      heat, awake, awakeDuration, awakeKills, ascended, ascents, kills, combo, rank, peak, lastKill,
      normalKills, nextElite, nextWave, nextSite, nextRite, nextEclipse, roundAt, roundStep,
      dashUntil, dashReady, dashAngle, perfect, slowUntil, graceUntil, guardAt, drainAt,
      extraLife, secondLife, revived, pendingChoice, earned, baseGold, opened, healed, totalDamage,
      bossLog, rewards, recentLoot, finalLoot, sortie, war, seed, terrain, broken, sky, sector,
      banner, cut, msg, notice, shake, guide, resumeAt, detail, commandHeight, W, H, S, U, hud,
    }));
    trail.push([at, { ...channels }]);
  };

  async function setup(o) {
    await Promise.all(Object.values(I).map((image) => image.decode()));
    resize();
    save.wins = 1;
    save.scores[1].wins = 1;
    save.open.fill(true);
    save.gold = 5000;
    Object.assign(save.settings, { bgm: 1, sfx: 3, large: !!o.large }); // not the defaults
    applyVolume();
    if (o.soul) {
      soulBook.known = [1, 2, 3, 4];
      soulBook.equipped.fill(o.soul);
    }
    if (!o.weak) {
      save.perks = [...caps];
      save.partners = [1, 0, 0];
      save.training.forEach((a, i) => Object.assign(a, { xp: 900, levels: [2, 2, 2], rune: i }));
      // One of each item, so that set bonuses and every signature come into play.
      for (const type of [0, 1, 2, 3, 4]) {
        const item = { uid: save.serial++, type, grade: 4, stats: [5, 9, 3, 2, 4, 3, 10, 1], set: o.hero ?? 0 };
        save.bag.push(item);
        for (let hero = 0; hero < 3; hero++)
          if (type > 2 || type === hero) save.loadouts[hero][itemSlot(item)] = item.uid;
      }
    }
    unlockSound();
    await new Promise((done) => setTimeout(done));
  }

  function steer(o, j) {
    const boss = foes.find((e) => e.b);
    let a = war ? -Math.PI / 2 : Math.PI / 2 - j / 48;
    if (boss && !war) a = angle(p, boss) + (dist(boss) > 110 ? 0 : 1.7);
    stick = null;
    keys = {};
    if (o.still) {
      p.hp = p.max;
      // Kills would turn every awakening into its stronger form.
      if (awake > 1) awake = 1;
      return;
    }
    if (o.keys)
      keys = { KeyD: Math.cos(a) > 0.4, KeyA: Math.cos(a) < -0.4, ArrowDown: Math.sin(a) > 0.4, KeyW: Math.sin(a) < -0.4 };
    else stick = { x: 60, y: 300, u: 30 * Math.cos(a), v: 30 * Math.sin(a) };
    if (j % (o.frames ? 65 : 300) === 64) dash(Math.cos(a), Math.sin(a));
  }

  function battle(o) {
    id = o.hero;
    runKind = o.kind;
    moon = o.moon;
    start();
    if (war) measureCommand();
    if (o.all) {
      blessings.forEach((_, i) => gifts.add(i));
      extraLife = true;
      guardAt = 0;
      deals.add(0).add(1).add(2).add(3);
      drainAt = 1;
    }
    if (o.fusion) setSoulForm(o.fusion);
    const seen = {};
    let picks = 0,
      stuck = 0;
    for (let j = 0; t < (o.seconds ?? 400) && mode !== "end"; j++) {
      // Slow frames make a phone lower its resolution.
      const dt = o.frames ? 0.04 : o.uneven ? [1 / 60, 1 / 120, 1 / 90][j % 3] : 1 / 60;
      tick(dt);
      if (mode !== "run") {
        seen[mode] = (seen[mode] || 0) + 1;
        notePage();
        draw();
        const buttons = [...menu.querySelectorAll("button:not([disabled])")];
        if (!buttons.length || ++stuck > 40) throw Error("stuck in " + mode);
        if (mode === "pause") resume();
        else buttons[picks++ % buttons.length].click();
        continue;
      }
      stuck = 0;
      steer(o, j);
      if (war && j % 900 === 450) formation(((j / 900) | 0) % 3);
      // Blessing, pact and upgrade each revive once; the fourth fall ends the battle.
      if (o.dying && j % 900 === 899) p.hp = -1;
      if (o.frames) {
        if (j % 65 === 64) slowUntil = t + 0.19; // as after a perfect dodge
        frame(performance.now());
      } else {
        update(dt);
        if (j % 8 === 0) draw();
      }
      if (j % 2400 === 2000) pauseGame();
      if (j % 60 === 0) mark(clock(t) + " " + mode);
    }
    if (mode === "end") seen.end = 1;
    mark("finish " + mode);
    return { kills, seen, mode, at: clock(t) };
  }

  // A seeded walk over every button, from the title through shop, forge and records.
  function walk(o) {
    for (let i = 0; i < (o.seed ?? 0); i++) Math.random();
    for (let grade = 0; grade < 15; grade++) findItem(grade % 4);
    save.gold = 50000;
    for (const a of [...save.bag])
      for (const [op, n] of [["up", 0], ["roll", 3], ...save.bag.map((v) => ["confirmFuse", v.uid])])
        if (save.bag.includes(a)) smith(a, op, n);
    // Clicks alone rarely get deep into a page, so now and then jump to one.
    const inspect = (hero) => {
      const item = save.bag.filter((a) => !inUse(a) && (a.type > 2 || a.type === hero)).at(-1);
      id = hero;
      armory(itemSlot(item), item.uid, true);
    };
    const pages = [title, shop, town, routes, armory, openWorkshop, training, soulGallery, journalPage,
      trophyPage, settingsPage, () => selectHero(2), () => inspect(0), () => inspect(1), () => inspect(2)];
    title();
    for (let j = 0; j < o.walk; j++) {
      if (j % 25 === 24 && mode !== "run") {
        war = null;
        pages[((j / 25) | 0) % pages.length]();
      }
      tick(0.5);
      notePage();
      draw();
      if (mode === "run") {
        for (let i = 0; i < 40 && mode === "run"; i++) update(1 / 60);
        draw();
        pauseGame();
      }
      const choices = [...menu.querySelectorAll("button:not([disabled]), select, summary")];
      if (!choices.length) throw Error("no way out of " + mode);
      const pick = choices[Math.floor(Math.random() * choices.length)];
      if (pick.matches("select")) {
        pick.selectedIndex = Math.floor(Math.random() * pick.options.length);
        pick.dispatchEvent(new Event("change", { bubbles: true }));
      } else pick.click();
      if (j % 20 === 0) mark("step " + j + " " + mode);
    }
    mark("last step " + mode);
    return { kills: 0, seen: {}, mode, at: o.walk + " steps" };
  }

  window.replay = {
    async play(o) {
      await setup(o);
      if (o.walk) return { ...walk(o), trail };
      const result = battle(o);
      // Once more on the same page: leftovers of the first battle must not show.
      // A corridor leaves the most behind; a boss rush reads nextBoss at once.
      mark("second battle");
      battle({ hero: (o.hero + 1) % 3, kind: o.kind === 1 ? 2 : 0, moon: o.moon, seconds: 25 });
      return { ...result, trail };
    },
  };
})();
