// Only the playable sovereign uses this state. Enemy bosses use boss.js.
let judgment;
function resetJudgment() {
  judgment = { drainAt: 1, charge: 0, casts: 0, flames: [] };
}
function drainSovereign() {
  if (t < judgment.drainAt) return;
  const seconds = Math.floor(t) - judgment.drainAt + 1;
  judgment.drainAt += seconds;
  if (p.hp > 1) p.hp = Math.max(1, p.hp - seconds);
}
const judgmentForms = [
  { interval: 2.4, count: 3, radius: 75, power: 45 },
  { interval: 1.5, count: 5, radius: 95, power: 50 },
  { interval: 0.9, count: 7, radius: 115, power: 65 },
];
function castJudgment(form) {
  const priority = (e) => e.b ? 2 : e.elite ? 1 : 0;
  const targets = nearby(p, 350).sort(
    (a, b) => priority(b) - priority(a) || dist(a) - dist(b),
  );
  if (!targets.length) return;
  judgment.charge = 0;
  judgment.casts++;
  for (let i = 0; i < form.count; i++) {
    const target = targets[i % targets.length];
    judgment.flames.push({
      target, x: target.x, y: target.y, at: t + 0.3 + i * 0.12,
      radius: form.radius, power: form.power + 5 * L[SKILL.WEAPON],
      side: i % 2 ? -1 : 1,
    });
  }
  cue("thunder", 0.26, 0.75, 0.1, "judgment");
}
function tickJudgment(dt) {
  const form = judgmentForms[ascended ? 2 : awake ? 1 : 0];
  judgment.charge = Math.min(1, judgment.charge + dt / form.interval);
  if (judgment.charge >= 1) castJudgment(form);
  for (const f of judgment.flames) {
    // Finish the strike at the last known position if its target dies.
    if (f.target.hp > 0) {
      f.x = f.target.x;
      f.y = f.target.y;
    }
    if (t < f.at) continue;
    area(f, f.radius, f.power, "#ff6824", true);
    burst(f, "#ffaf45", reduced || detail === 1 ? 3 : 14);
  }
  if (judgment.flames.length)
    judgment.flames = judgment.flames.filter((f) => f.at > t);
}
function drawJudgment() {
  const simple = reduced || detail === 1;
  for (const f of judgment.flames) {
    const fall = (f.at - t) / 0.3;
    if (fall > 1) continue;
    g.save();
    g.translate(f.x, f.y);
    const r = f.radius * 0.4;
    ring(0, 0, r, "#46127680");
    if (simple) ring(0, 0, r, "#f4c879", false);
    else seal(0, 0, r, "#f4c879", t * 3);
    g.translate(f.side * 62 * fall, -180 * fall);
    g.rotate(f.side * 0.33);
    if (!simple) {
      glow(0, 0, r, "#bc48ff");
      for (let i = 5; i > 0; i--)
        ring(0, -i * 10, 15 - 2 * i, i > 2 ? "#381052ce" : "#ad41efdc");
    }
    ring(0, 0, r * 0.35, "#ff602e");
    ring(0, 0, r * 0.2, "#fff3a3");
    g.restore();
  }
}
function drawSovereignHUD() {
  box(6, 76, 130, 18, "#090c18ca");
  hudText("冥王の代償 −1/秒", 71, 89, 12, "#ffa397", 124);
  box(6, 225, 108, 32, "#090c18c9");
  hudText("冥王の裁き", 60, 241, 12, "#e1b2ff", 102);
  bar(12, 248, 96, 4, judgment.charge, "#cd82ff");
}
