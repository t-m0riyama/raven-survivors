let seed,
  terrain = [],
  broken,
  sky,
  sector;
function initField() {
  seed = Math.floor(rand() * 1e6);
  broken = new Set();
  sector = null;
  sky = 0;
}
const climate = ["晴夜", "豪雨", "雷雨", "火山灰"];
function fieldTick() {
  const x = Math.floor(p.x / 210),
    y = Math.floor(p.y / 210);
  const key = x + ":" + y;
  if (key !== sector) {
    terrain = [];
    sector = key;
    for (let i = x - 4; i <= x + 4; i++)
      for (let j = y - 4; j <= y + 4; j++) {
        const code = i + ":" + j;
        let h = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ seed) >>> 0;
        h = Math.imul(h ^ (h >>> 13), 1597334677) >>> 0;
        const a = {
          x: i * 210 + 53 + (h % 105),
          y: j * 210 + 55 + ((h >>> 8) % 100),
          type: (h >>> 20) % 4,
          code,
        };
        if (!broken.has(code) && Math.hypot(a.x, a.y) > 105 && (!war || (Math.abs(a.x)>222 && Math.abs(a.y-war.fort.y)>340))) terrain.push(a);
      }
  }
  sky = (seed + Math.floor(t / 40)) % 4;
  for (const a of terrain) {
    if (a.gone || Math.abs(a.x - p.x) > 50 || dist(a) > 36) continue;
    if (a.type === 0 || t < dashUntil) {
      a.gone = true;
      broken.add(a.code);
      burst(a, "#e5b76c", 9);
      if (a.type === 0) {
        earn(3);
        effect(a, "#ffcf62", 15, null, "金貨 +3");
      }
    } else Object.assign(p, point(a, 36, angle(a, p)));
  }
}
function drawField() {
  for (const a of terrain) {
    if (a.gone || !visible(a.x, a.y, 60)) continue;
    const { x, y, type } = a;
    g.save();
    g.translate(x, y);
    g.scale(1, 0.42);
    ring(0, 0, 24, "#0606109a");
    g.restore();
    if (type === 0) {
      box(x - 13, y - 18, 26, 29, "#894921");
      for (const dy of [-18, -8, 6]) box(x - 14, y + dy, 28, 4, "#d3ab6b");
      text("◆", x, y + 3, 10);
    } else if (type === 1) {
      box(x - 5, y - 24, 10, 34, "#53392a");
      for (let j = 0; j < 3; j++) {
        g.beginPath();
        g.moveTo(x, y - 38 - j * 10);
        g.lineTo(x - 24 + j * 4, y - j * 12);
        g.lineTo(x + 24 - j * 4, y - j * 12);
        g.fillStyle = ["#132627", "#234339", "#396159"][j];
        g.fill();
      }
    } else {
      box(x - 14, y - 25, 28, 36, "#363647");
      box(x - 16, y - 26, 32, 4, "#888596");
      box(x - 18, y + 7, 36, 6, "#595969");
      text(type === 2 ? "✝" : "◇", x, y + 2, 21, "#b2a7a0");
    }
  }
}
