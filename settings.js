// save.settings gets its defaults in game.html: the first resize() runs before
// any module. Do not read `reduced` at the top level here, it is declared later.
const volumeNames = ["切", "小", "中", "大"];
const volumeSteps = [0, 0.5, 1, 1.5];
// iOS leaves the volume of an audio element to the device buttons, so offer only
// on and off there. Reading the value back is no test: Safari returns what was
// assigned. iPadOS calls itself a Mac, but has touch points.
const musicLevels = !(
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
);
const settingRows = [
  musicLevels
    ? ["bgm", "BGM音量", volumeNames.map((name, i) => [name, i])]
    : ["bgm", "BGM", [["切", 0], ["入", 2]]],
  ["sfx", "効果音音量", volumeNames.map((name, i) => [name, i])],
  ["shake", "画面の揺れ", [["なし", false], ["あり", true]]],
  ["numbers", "ダメージ数値", [["隠す", false], ["表示", true]]],
  ["large", "戦闘中の文字", [["標準", false], ["大", true]]],
];
// Until the player chooses, follow the operating system's reduced motion.
function shakeOn() {
  return save.settings.shake ?? !reduced;
}
function settingsPage() {
  const paused = mode === "pause";
  const rows = settingRows
    .map(([key, name, options]) => {
      let now = key === "shake" ? shakeOn() : save.settings[key];
      if (key === "bgm" && !musicLevels && now) now = 2;
      return `<div class="setting" role="group" aria-label="${name}"><span>${name}</span><div>${options
        .map(
          ([text, value]) =>
            `<button data-set="${key}" data-value="${value}" aria-pressed="${now === value}">${text}</button>`,
        )
        .join("")}</div></div>`;
    })
    .join("");
  const again = save.guided === "again";
  const body = `<h2>設定</h2>${rows}<button data-guide aria-pressed="${again}">${again ? "✓ 次の通常戦で操作案内を表示" : "操作案内をもう一度見る"}</button><button class="quiet" ${paused ? 'data-back onclick="pauseScreen()"' : 'data-nav="home"'}>戻る</button>`;
  // Reuse known modes: draw() treats any other one as a running fight.
  if (paused) screen("pause", body);
  else screen("hub", `<section class="hub">${body}</section>`);
}
menu.addEventListener("click", (event) => {
  const button = event.target.closest("[data-set],[data-guide]");
  if (!button) return;
  if (button.hasAttribute("data-guide"))
    save.guided = save.guided === "again" ? true : "again";
  else save.settings[button.dataset.set] = JSON.parse(button.dataset.value);
  persist();
  applyVolume();
  refresh(settingsPage);
  if (button.dataset.set === "sfx") {
    unlockSound();
    cue("steel", 0.3, 1.35);
  }
});

// First normal battle only: three short hints that never stop the fight.
// Decide once whether this save predates the guide, before other modes add records.
save.guided ??= !!(save.wins || save.best || save.time);
let guide = null;
function resetGuide() {
  guide =
    runKind === RUN.NORMAL && save.guided !== true
      ? { step: 0, since: 0, x: p.x, y: p.y }
      : null;
}
function guideText() {
  return mobile
    ? ["ドラッグで移動", "水色の結晶を集めて強化", "フリックか2本目の指で回避"]
    : ["矢印キー・WASD・ドラッグで移動", "水色の結晶を集めて強化", "Spaceキーで回避"];
}
function guideTick() {
  if (!guide) return;
  const age = t - guide.since;
  const done = [dist(guide) > 70, xp > 0 || lv > 1, dashUntil > guide.since][
    guide.step
  ];
  // Keep each hint readable, and never leave one on screen for good.
  if (age < 2 || (!done && age < 15)) return;
  guide.step++;
  guide.since = t;
  if (guide.step < 3) return;
  guide = null;
  save.guided = true;
  persist();
}
function drawGuide() {
  if (!guide) return;
  // On a wide screen stay to the right, clear of the hero and the rewards.
  const x = hud.wide ? hud.w - 150 : hud.w / 2,
    y = rewardTop() + (hud.wide ? 42 : -44);
  box(x - 135, y - 20, 270, 30, "#081119e0");
  hudText(guideText()[guide.step], x, y, 15, "#fff4d8", 258);
}
