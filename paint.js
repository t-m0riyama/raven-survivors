// Drawing tools shared by the battlefield and the HUD.
function box(x, y, w, h, col) {
  g.fillStyle = col;
  g.fillRect(x, y, w, h);
}
const labelCache = new Map();
const hudScale = () =>
  (save.settings.large ? 1.15 : 1) * Math.max(1, Math.min(1.28, 1 / U));
// HUD text. Long labels are squeezed into max instead of overflowing.
function hudText(s, x, y, size, col, max) {
  // A short screen (Safari's toolbar leaves about 310px in landscape) makes
  // U small; enlarge the text to stay near 12 real pixels.
  size = Math.max(12, size) * hudScale();
  g.font = "bold " + size + "px serif";
  g.textAlign = "center";
  g.fillStyle = col;
  g.fillText(s, x, y, max);
}
// Battlefield text. Small ornaments may shrink, readable labels may not.
function text(s, x, y, size = 14, col = "white") {
  if (size > 10) size = Math.max(size, 12 / S);
  if (typeof s === "number" || eliteNames.includes(s)) {
    const key = [s, size, col].join("/");
    let tile = labelCache.get(key);
    if (!tile) {
      tile = layer(
        Math.ceil((String(s).length + 1) * size * 2),
        size * 4,
        (ctx) => {
          ctx.scale(2, 2);
          ctx.font = "bold " + size + "px serif";
          ctx.textAlign = "center";
          ctx.fillStyle = col;
          ctx.fillText(s, ctx.canvas.width / 4, size * 1.3);
        },
      );
      if (labelCache.size >= 128)
        labelCache.delete(labelCache.keys().next().value);
      labelCache.set(key, tile);
    }
    g.drawImage(
      tile,
      x - tile.width / 4,
      y - size * 1.3,
      tile.width / 2,
      tile.height / 2,
    );
    return;
  }
  g.font = "bold " + size + "px serif";
  g.textAlign = "center";
  g.fillStyle = col;
  g.fillText(s, x, y);
}
function ring(x, y, r, col, fill = true) {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = col;
  g.strokeStyle = col;
  fill ? g.fill() : g.stroke();
}
function sprite(k, x, y, h, dir = 1) {
  let a = I[k];
  if (!a.naturalWidth) return;
  let w = (h * a.width) / a.height;
  g.save();
  g.translate(x, y);
  g.scale(dir, 1);
  g.drawImage(a, -w / 2, -h / 2, w, h);
  g.restore();
}
function bar(x, y, w, h, q, col) {
  box(x - 1, y - 1, w + 2, h + 2, "#ad9469");
  box(x, y, w, h, "#09131b");
  box(x, y, w * Math.min(1, Math.max(0, q)), h, col);
}
// Also shrinks the trailing bar a little: call it once per enemy and frame.
function enemyBar(e, x, y, w, h, color) {
  const q = e.hp / e.max;
  e.shadowHP = Math.max(q, (e.shadowHP ?? 1) - 0.012);
  bar(x, y, w, h, e.shadowHP, "#e4b36e");
  box(x, y, w * Math.max(0, q), h, color);
}
function glow(x, y, r, color) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, color.slice(0, 7) + "00");
  box(x - r, y - r, r * 2, r * 2, grad);
}
function seal(x, y, r, col, time) {
  g.save();
  g.translate(x, y);
  g.rotate(time);
  ring(0, 0, r, col, false);
  ring(0, 0, r * 0.88, col, false);
  g.strokeStyle = col;
  g.beginPath();
  for (let j = 0; j < 24; j++) {
    g.rotate(Math.PI / 12);
    g.moveTo(0, -r);
    g.lineTo(0, -r * (j % 3 ? 0.94 : 0.79));
    if (j % 4 === 0) {
      g.moveTo(0, -r * 0.88);
      g.lineTo(r * 0.762, r * 0.44);
    }
  }
  g.stroke();
  g.restore();
}
// Pre-render repeated sprites at twice their logical resolution.
function layer(w, h, paint) {
  const tile = document.createElement("canvas");
  tile.width = w;
  tile.height = h;
  paint(tile.getContext("2d"));
  return tile;
}
function visible(x, y, r = 30) {
  return Math.abs(x - p.x) < W / 2 + r && Math.abs(y - p.y) < H / 2 + r;
}
