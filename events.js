const sites = ["防衛拠点", "闇商人", "呪いの宝箱"];
let site, nextSite;
function resetSites() {
  site = null;
  nextSite = 0;
}
function siteTick(dt) {
  if (t >= [18, 96, 178][nextSite]) {
    const k = nextSite++;
    site = { ...point(p, 135, rand()), k, progress: 0 };
    announce(sites[k] + "　探索の印");
    mapAt = -1;
  }
  if (!site) return;
  const d = dist(site);
  if (site.k === 0 && d < 80) {
    site.progress += dt;
    if (site.progress >= 8) {
      chests.push({ ...site, tier: 2 });
      site = null;
      announce("防衛成功");
    }
  } else if (site.k === 2) {
    if (!site.triggered && d < 44) {
      site.triggered = true;
      for (let i = 0; i < 12; i++) {
        const q = point(site, 164, (i * Math.PI) / 6);
        recruit(1 + (i % 5), q.x, q.y).cursed = true;
      }
      announce("呪いの軍勢を全滅させろ");
    } else if (site.triggered && !foes.some((e) => e.cursed)) {
      chests.push({ ...site, tier: 3 });
      site = null;
      announce("呪いを解いた");
    }
  }
}
function visitMerchant() {
  if (site?.k !== 1 || dist(site) > 44) return;
  site = null;
  screen(
    "merchant",
    `<h2>闇商人</h2><small>金貨 ◆ ${save.gold}　購入は1点のみ</small>
 <button data-cost="25" ${save.gold < 25 || noHeal() ? "disabled" : ""}>薬草　HP＋60　◆25</button>
 <button data-cost="60" ${save.gold < 60 ? "disabled" : ""}>銀の宝箱　◆60</button>
 <button data-cost="0">立ち去る</button>`,
  );
}
menu.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-cost]");
  if (mode !== "merchant" || !b) return;
  const cost = Number(b.dataset.cost);
  if (cost > save.gold) return;
  save.gold -= cost;
  persist();
  if (cost === 60) {
    screen("run");
    loot(1);
    return;
  }
  if (cost === 25) heal(60);
  screen("run");
});
function drawSite() {
  if (!site) return;
  const { x, y, k, progress } = site;
  const ink = ["#90f8c2", "#ffce77", "#fc7696"][k];
  seal(x, y, k ? 33 : 80, ink, reduced ? 0 : t * 0.5);
  text(["⚑", "◆", "☠︎"][k], x, y, 29, ink);
  text(
    sites[k] +
      (k === 0
        ? " " + Math.ceil(8 - progress) + "秒"
        : site.triggered
          ? " 戦闘中"
          : ""),
    x,
    y + 25,
    13,
    ink,
  );
}
