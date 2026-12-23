// Two different signs in the same place read as a third one: 人 on 日 looks like 囚. No puzzle notices, no error is thrown, so both players look for it
// after every step. Everything that is written in the world counts: ink.signs(...) and the paper leaves.
//
//   doubles({ app, stage, ink })  →  ['人 and 日 lie on each other at 2.8, 0.4, 1.1']
//
// The function is sent into the browser as text (tools/bot.mjs), so it uses nothing from outside.
export function doubles({ app, stage, ink }) {
  const c = app.ctx, all = [], out = [], s = { x: 0, y: 0 }, eye = app.cam.cam.position; if (!c || app.cover > 0.5) return out;
  const put = (char, x, y, z, size, nx, ny, nz) => { if (app.cam.project(x, y, z, s) && s.x > 0 && s.y > 0 && s.x < app.width && s.y < app.height) all.push({ char, x, y, z, size, nx, ny, nz }); };
  const names = (mesh) => { const t = mesh.material?.uniforms?.tInk?.value; for (const a of [ink?.atlas, ink?.large]) if (a && a.target.tex === t) return a.keys; return []; };
  const walk = (o) => {
    if (!o.visible) return; const g = o.geometry, a = g?.attributes;
    if (a?.iPos && a.iInk && a.iRot && !a.iAct) {
      const m = o.matrixWorld.elements, P = a.iPos.array, R = a.iRot.array, I = a.iInk.array, keys = names(o), k = Math.hypot(m[0], m[1], m[2]);
      for (let i = 0; i < g.instanceCount; i++) {
        const j = i * 4; if (I[j + 1] < 0.35 || I[j + 2] < 0.3 || P[j + 3] < 0.02) continue; // not written yet, faded, shrunk
        const x = P[j], y = P[j + 1], z = P[j + 2], [a1, b, d, w] = [R[j], R[j + 1], R[j + 2], R[j + 3]], nx = 2 * (a1 * d + w * b), ny = 2 * (b * d - w * a1), nz = 1 - 2 * (a1 * a1 + b * b);
        put((keys[I[j]] ?? `#${I[j]}`).replace(/\d+$/, ''), m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], P[j + 3] * k, (m[0] * nx + m[4] * ny + m[8] * nz) / k, (m[1] * nx + m[5] * ny + m[9] * nz) / k, (m[2] * nx + m[6] * ny + m[10] * nz) / k);
      }
    }
    for (const q of o.children) walk(q);
  };
  for (const root of [c.scene, c.fx, c.paint, c.ink, app.pipe.letters]) if (root?.children) walk(root);
  for (const p of stage?.sheets?.list ?? []) { if (!p.visible || !p.glyph || p.grow < 0.5) continue; const q = stage.sheets.middle(p, p.pos.clone()), l = Math.hypot(eye.x - q.x, eye.y - q.y, eye.z - q.z); put(p.glyph, q.x, q.y, q.z, p.size * 0.6, (eye.x - q.x) / l, (eye.y - q.y) / l, (eye.z - q.z) / l); }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j]; if (a.char === b.char) continue;
    const big = Math.max(a.size, b.size), small = Math.min(a.size, b.size), d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    if (big > small * 2.2 || d > small * 0.42 || a.nx * b.nx + a.ny * b.ny + a.nz * b.nz < 0.6) continue; // a label on a banner, neighbours, the other side of a plate
    out.push(`${a.char} and ${b.char} lie on each other at ${a.x.toFixed(1)}, ${a.y.toFixed(1)}, ${a.z.toFixed(1)} (${small.toFixed(2)} m tall, ${d.toFixed(2)} m apart)`);
  }
  return [...new Set(out)];
}
