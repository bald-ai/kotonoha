/**
 * Houses. One kit for the lantern town, the river people and farms: dark timber, paper windows, deep eaves, a big quiet roof.
 *
 *   st.put(house, { floors: 2, snow: 0.32, glow: ctx.ch('カメラ'), mirror: true }, [-17.8, -0.5]);
 *
 * The front line (paper, posts) lies at z = 0 and the house runs back to -depth, so houses in a row line up by their fronts.
 * faces.window = the big shop window for a picture, faces.sign = the board over the eaves, at.hook = where a sign hangs under the eaves.
 */
import { INK, PIGMENT as C } from '../../core/look-palette';
import { Geo, clamp, hash3, mix, noise2, smoothstep, type Col, type Part, type V2, type V3 } from '../geo';
import { built, lineOf, palOf, type Built, type PropOpts } from './common';
import { sweptRoof } from './shrine';

/** Thick snow lying on any surface: base(u, v) = the surface, u and v 0..1, seen from outside. It swells in the middle and hangs over the edges a little. */
export function snowOn(g: Geo, base: (u: number, v: number) => V3, up: V3, thick: number, o: { nu?: number; nv?: number; word?: number; line?: 'thin' | 'normal'; seed?: number; /** how far it droops over the lower edges. Default 0.55 of its thickness */ hang?: number } = {}): Part {
  const nu = o.nu ?? 12, nv = o.nv ?? 5, at = (i: number, n: number) => (i <= 0 ? 0 : i >= n + 2 ? 1 : i === 1 ? 0.012 : i === n + 1 ? 0.988 : (i - 1) / n), full = (t: number) => Math.sqrt(1 - (1 - clamp(t / 0.22, 0, 1)) ** 2), sd = o.seed ?? 3, hang = o.hang ?? thick * 0.55;
  return g.sheet(nu + 2, nv + 2, (a, b) => { const i = Math.round(a * (nu + 2)), j = Math.round(b * (nv + 2)), u = at(i, nu), v = at(j, nv), rim = i === 0 || j === 0 || i === nu + 2 || j === nv + 2, p = base(u, v), k = rim ? -0.02 - (j === 0 || j === nv + 2 ? hang * (0.5 + 0.5 * noise2(u * 5.3 + sd * 3.1, j * 0.7 + sd)) ** 1.4 : 0) : thick * (0.5 + 0.5 * Math.min(full(Math.min(u, 1 - u)), full(Math.min(v, 1 - v)))) * (0.9 + 0.22 * (hash3(i, j, 1, sd) - 0.5)); return [p[0] + up[0] * k, p[1] + up[1] * k, p[2] + up[2] * k]; }, { color: C.gofun, kind: 'snow', word: o.word ?? 0, line: o.line ?? 'normal' }).smooth(62);
}

export interface HouseOpts extends PropOpts {
  /** Along the street. Default 3.4. */ width?: number; /** Default 3.6. */ depth?: number; /** Default 1. */ floors?: 1 | 2;
  /** 'eaves' = the slope looks at the street (default): a big white plane under snow. 'gable' = the pointed end does. */ roof?: 'eaves' | 'gable';
  /** What the roof is made of. Default 'tile'. */ cover?: 'tile' | 'straw' | 'bark';
  /** Thick snow on the roofs, metres. Default 0. */ snow?: number;
  /** 'shop' = one wide paper window and a door. 'home' = a door between two small windows. 'closed' = a shutter. */ front?: 'shop' | 'home' | 'closed';
  /** Door on the left instead of the right. */ mirror?: boolean;
  /** Size of the shop window. Default 2.2 x 1.65 */ window?: V2;
  /** Reveal channel of windows and their light, when it is not the house's own. */ glow?: number; /** Windows shine at night. Default true. */ lit?: boolean;
  wall?: 'plaster' | 'wood'; /** Colour of the cloth over the door. false = none */ cloth?: Col | false;
  /** On legs this high, with a veranda in front (river people). Default 0. */ stilts?: number;
}
export function house(g: Geo, o: HouseOpts = {}): Built {
  const W = o.width ?? 3.4, D = o.depth ?? 3.6, two = o.floors === 2, B = palOf(o).built, G = palOf(o).ground, word = o.word ?? 0, seed = o.seed ?? 1, w = { kind: 'wood' as const, word }, m = o.mirror ? -1 : 1, front = o.front ?? 'shop', sn = o.snow ?? 0, st = o.stilts ?? 0, y0 = st > 0 ? st : 0.2;
  const h1 = 2.5, h2 = two ? 1.55 : 0.25, yT = y0 + h1 + h2, lit = o.lit !== false, glow = o.glow ?? word, pane = lit ? { kind: 'emissive' as const, color: B.glow, word: glow } : { kind: 'paper' as const, color: B.paper, word: glow }, wall = o.wall === 'wood' ? mix(B.wood, B.wood2, 0.45) : B.plaster, wk = o.wall === 'wood' ? 'wood' as const : 'matte' as const;
  const cover = o.cover ?? 'tile', rc = cover === 'straw' ? B.straw : cover === 'bark' ? mix(B.wood2, B.roof2, 0.35) : B.roof, rk = cover === 'straw' ? 'straw' as const : 'roof' as const, thick = cover === 'straw' ? 0.34 : 0.13, faces: Built['faces'] = {}, lights: Built['lights'] = [], at: Record<string, V3> = {}, walk: Built['walk'] = [];
  const back = -D, mid = -D / 2;
  /** A framed paper window; its lower left corner at x, y. */
  const win = (key: string, x: number, y: number, ww: number, hh: number, z: number, nx: number, ny: number) => {
    g.box(ww, hh, 0.03, pane).move(x + ww / 2, y, z + 0.015); const f = { ...w, color: B.wood2 };
    for (const s of [0, 1]) { g.box(0.07, hh + 0.12, 0.08, f).move(x + s * ww, y - 0.06, z + 0.03); g.box(ww + 0.14, 0.07, 0.08, f).move(x + ww / 2, y - 0.07 + s * (hh + 0.07), z + 0.03); }
    for (let i = 1; i < nx; i++) g.box(0.028, hh, 0.03, { ...f, line: 'thin' }).move(x + (i * ww) / nx, y, z + 0.04); for (let i = 1; i < ny; i++) g.box(ww, 0.028, 0.03, { ...f, line: 'thin' }).move(x + ww / 2, y + (i * hh) / ny - 0.014, z + 0.04);
    faces[key] = { at: [x + ww / 2, y + hh / 2, z + 0.06], normal: [0, 0, 1], up: [0, 1, 0], w: ww * 0.92, h: hh * 0.92 };
  };
  const part = g.group(() => {
    // --- feet
    if (st > 0) {
      const V = 1.15; for (const x of [-1, -0.34, 0.34, 1]) for (const z of [V - 0.12, mid * 0.5, back + 0.25]) g.rod([x * (W / 2 - 0.08) * 1.03, -1.1, z], [x * (W / 2 - 0.08), y0 - 0.1, z], 0.085, { ...w, sides: 6, color: B.wood2, line: 'thin' }).shade(0.5, 0.9);
      g.box(W + 0.3, 0.12, D + V + 0.15, { ...w, color: mix(B.wood, B.grey, 0.4), bevel: 0.02 }).move(0, y0 - 0.12, (V - D) / 2);
      for (let i = 0; i <= 5; i++) g.box(0.06, 0.62, 0.06, { ...w, color: B.wood2, line: 'thin' }).move((i / 5 - 0.5) * (W + 0.14), y0, V - 0.02); for (const y of [0.32, 0.6]) g.box(W + 0.22, 0.05, 0.05, { ...w, color: B.wood2, line: 'thin' }).move(0, y0 + y, V - 0.02);
      walk.push({ nav: [[-W / 2, y0, V / 2], [W / 2, y0, V / 2]], width: V - 0.3 });
    } else g.box(W + 0.16, 0.26, D + 0.16, { kind: 'stone', word, color: G.stone2, bevel: 0.03 }).move(0, -0.06, mid);
    // --- body
    g.box(W - 0.06, h1 + (two ? h2 : 0.3), D - 0.06, { kind: wk, word, color: wall }).move(0, y0, mid - 0.03).shade(0.78, 1);
    const post = { ...w, color: B.wood2 }, side = m * W * 0.5, dw = 0.82, wx = front === 'shop' ? o.window ?? [Math.min(2.2, W - dw - 0.5), 1.65] as const : [0.72, 0.8] as const;
    for (const x of [-1, 1]) for (const z of [0, back + 0.06]) g.box(0.13, h1 + h2, 0.13, post).move(x * (W / 2 - 0.05), y0, z);
    g.box(W, 0.13, 0.12, post).move(0, y0 + h1 - 0.3, 0.02); g.box(W, 0.1, 0.12, post).move(0, y0, 0.02);
    // --- ground floor
    const dx = front === 'home' ? 0 : side - m * (dw / 2 + 0.16), dh = 1.78;
    if (front === 'closed') { const nb = 7, bw = (W - 0.3) / nb; for (let i = 0; i < nb; i++) g.box(bw - 0.015, 1.95, 0.05, { ...w, color: mix(B.wood, B.grey, 0.25 + 0.4 * hash3(i, 1, 1, seed)), line: 'thin' }).move((i + 0.5) * bw - (W - 0.3) / 2, y0 + 0.12, 0.02); for (const y of [0.42, 1.62]) g.box(W - 0.36, 0.09, 0.05, { ...post, bevel: 0.01 }).move(0, y0 + y, 0.06); faces.window = { at: [0, y0 + 1.15, 0.06], normal: [0, 0, 1], up: [0, 1, 0], w: W - 0.5, h: 1.6 }; }
    else {
      g.box(dw, dh, 0.04, { ...w, color: mix(B.wood2, INK.sumi, 0.35) }).move(dx, y0 + 0.1, 0.0); g.box(dw * 0.86, dh * 0.42, 0.03, { ...pane, shade: 0.8 }).move(dx, y0 + 0.1 + dh * 0.5, 0.015); for (const s of [-1, 0, 1]) g.box(0.05, dh, 0.06, post).move(dx + s * dw * 0.5, y0 + 0.1, 0.03); g.box(dw + 0.1, 0.08, 0.08, post).move(dx, y0 + 0.1 + dh, 0.03);
      if (o.cloth !== false) for (let i = 0; i < 3; i++) g.sheet(1, 3, (u, v) => { const x = (u + i) * (dw / 3) - dw / 2 + (u ? -0.012 : 0.012), y = -v * 0.55; return [dx + x, y0 + 0.1 + dh - y - 0.55 - 0.02, 0.1 + 0.05 * Math.sin((u + i) * 2.4) * (1 - v)]; }, { double: true, kind: 'cloth', word, color: o.cloth ?? B.cloth, line: 'thin' });
      if (front === 'shop') win('window', m > 0 ? -W / 2 + 0.2 : W / 2 - 0.2 - wx[0], y0 + 0.42, wx[0], wx[1], 0, 3, 2);
      else for (const s of [-1, 1]) win(s < 0 ? 'window' : 'window2', s * (W * 0.3) - wx[0] / 2, y0 + 0.82, wx[0], wx[1], 0, 2, 2);
      if (lit) { const f = faces.window; lights.push({ at: [f.at[0], f.at[1], 0.7], r: 3 }); }
    }
    at.door = [dx, y0, 0.25]; at.step = [dx, 0, st > 0 ? 1.4 : 0.75];
    if (st <= 0) g.box(dw + 0.3, 0.12, 0.4, { kind: 'stone', word, color: G.stone, bevel: 0.03 }).move(dx, -0.02, 0.26);
    // --- the little roof over the shop front
    const py = y0 + h1 - 0.02, po = 0.95, pent = (u: number, v: number): V3 => [(u - 0.5) * (W + 0.24), py - 0.36 + v * 0.4 + 0.03 * (2 * u - 1) ** 2, po * (1 - v) + 0.02];
    if (two || front === 'shop') {
      g.sheet(4, 1, (u, v) => pent(u, v), { ...w, kind: 'roof', color: rc }); g.sheet(4, 1, (u, v) => { const p = pent(u, 1 - v); return [p[0], p[1] - 0.07, p[2]]; }, { ...w, color: B.wood2, shade: 0.5 }); g.box(W + 0.26, 0.09, 0.05, { ...w, color: mix(B.wood2, B.roof2, 0.4) }).move(0, py - 0.43, po);
      for (const s of [-1, 0, 1]) g.beam([s * W * 0.42, py - 0.72, 0.05], [s * W * 0.42, py - 0.42, po - 0.12], 0.05, 0.06, { ...post, line: 'thin' });
      if (sn > 0) snowOn(g, pent, [0, 0.93, 0.36], sn * 0.62, { nu: 11, nv: 2, word, seed });
      at.hook = [dx * 0.0 + (front === 'closed' ? 0 : faces.window.at[0]), py - 0.46, po - 0.06];
    } else at.hook = [0, py - 0.12, 0.5];
    // --- upper floor
    if (two) { const uw = W * 0.62, uz = -0.02; win('upper', -uw / 2, y0 + h1 + 0.42, uw, 0.72, uz, 5, 1); g.box(W, 0.11, 0.12, post).move(0, yT - 0.12, 0.0); }
    faces.sign = { at: [0, y0 + h1 + 0.32, two ? 0.62 : 0.5], normal: [0, 0, 1], up: [0, 1, 0], w: W * 0.72, h: 0.5 };
    // --- the big roof
    const over = 0.55, half = D / 2 + over, lift = 0.1;
    if ((o.roof ?? 'eaves') === 'eaves') {
      const H = D * 0.42, prof: V2[] = [-1, -0.72, -0.44, -0.2, 0, 0.2, 0.44, 0.72, 1].map((t) => [-t * half + mid, yT - 0.2 + (H + 0.2) * Math.pow(1 - Math.abs(t), 1.22)] as const);
      sweptRoof(g, prof, W / 2 + 0.42, thick, { color: rc, edge: cover === 'straw' ? mix(rc, C.bark, 0.25) : mix(B.roof2, B.wood, 0.25), word, lift, kind: rk });
      for (const s of [-1, 1]) g.poly([[s * (W / 2 - 0.03), yT - 0.02, back + 0.05], [s * (W / 2 - 0.03), yT - 0.02, 0], [s * (W / 2 - 0.03), yT + H * 0.86, mid]].map((q) => q as unknown as V3).sort((a, b) => (s > 0 ? b[2] - a[2] : a[2] - b[2])), { kind: wk, word, color: wall, shade: 0.75, double: true });
      if (sn <= 0) g.box(W + 0.9, 0.16, 0.24, { ...w, kind: rk, color: mix(rc, INK.sumi, 0.35), bevel: 0.03 }).move(0, yT + H - 0.02, mid);
      else snowOn(g, (u, v) => { const t = v * 2 - 1, X = (u - 0.5) * (W + 0.94), k = Math.abs(t); return [X, yT - 0.2 + (H + 0.2) * Math.pow(1 - Math.min(1, k), 1.22) - 0.06 * smoothstep(0.86, 1, k) + lift * Math.abs(2 * u - 1) ** 3, mid - t * half]; }, [0, 0.96, 0.0], sn, { nu: 14, nv: 8, word, seed });
      at.ridge = [0, yT + H + sn, mid]; at.eave = [0, yT - 0.2, half + mid];
    } else {
      const H = W * 0.5, hw = W / 2 + 0.42, len = D / 2 + over, prof: V2[] = [-1, -0.7, -0.4, 0, 0.4, 0.7, 1].map((t) => [-t * hw, yT - 0.12 + (H + 0.12) * Math.pow(1 - Math.abs(t), 1.12)] as const);
      g.group(() => { sweptRoof(g, prof, len, thick, { color: rc, edge: cover === 'straw' ? mix(rc, C.bark, 0.25) : mix(B.roof2, B.wood, 0.25), word, lift: 0.08, kind: rk }); if (sn > 0) snowOn(g, (u, v) => { const t = v * 2 - 1, k = Math.abs(t); return [(u - 0.5) * (len * 2 + 0.1), yT - 0.12 + (H + 0.12) * Math.pow(1 - Math.min(1, k), 1.12) - 0.05 * smoothstep(0.86, 1, k), -t * hw]; }, [0, 0.97, 0], sn, { nu: 9, nv: 8, word, seed }); else g.box(len * 2 + 0.06, 0.15, 0.22, { ...w, kind: rk, color: mix(rc, INK.sumi, 0.35), bevel: 0.03 }).move(0, yT + H - 0.01, 0); }).rotY(Math.PI / 2).move(0, 0, mid);
      g.poly([[-W / 2 + 0.05, yT - 0.05, 0], [W / 2 - 0.05, yT - 0.05, 0], [0, yT + H * 0.9, 0]], { kind: wk, word, color: wall }); g.beam([0, yT - 0.05, 0.03], [0, yT + H * 0.82, 0.03], 0.09, 0.07, { ...post, line: 'thin' }); g.box(W * 0.62, 0.09, 0.07, { ...post, line: 'thin' }).move(0, yT + H * 0.28, 0.03);
      at.ridge = [0, yT + H + sn, mid]; at.eave = [W / 2 + 0.42, yT - 0.12, 0];
    }
    if (st > 0) { const y = y0 + h1 - 0.45; for (let i = 0; i < 2; i++) { const x = (i ? 1 : -1) * W * 0.4; g.sphere(0.15, { ...pane, seg: 8, line: 'normal' }).scale(1, 1.15, 1).move(x, y - 0.2, 0.75); g.rod([x, y - 0.04, 0.75], [x, y + 0.3, 0.75], 0.012, { sides: 4, color: B.black, word, line: 'thin' }); } }
  }, lineOf(o));
  const X = W / 2 + 0.05;
  return built(part, { block: [[[-X, back], [X, back], [X, 0.12], [-X, 0.12]]], walk, lights, faces, at: { front: [0, 0, 1.6], ...at } });
}

export interface TownOpts extends PropOpts { /** How many houses. Default 26. */ n?: number; /** Across. Default 34 */ width?: number; /** Rows behind each other, each higher than the one before. Default 3 */ rows?: number; /** Rise per row. Default 1.7 */ rise?: number; /** Metres between rows. Default 5 */ gap?: number; /** Share of lit windows. Default 0.7, 0 = a dark town */ lit?: number; snow?: boolean; /** A fire tower sticks out of the roofs. Default true. */ tower?: boolean; glow?: number }
/** A town in the distance: roofs above roofs with a few warm windows. About 60 triangles a house, one block of colour; for the background only. */
export function farTown(g: Geo, o: TownOpts = {}): Built {
  const n = o.n ?? 26, W = o.width ?? 34, rows = o.rows ?? 3, rise = o.rise ?? 1.7, gap = o.gap ?? 5, B = palOf(o).built, word = o.word ?? 0, seed = o.seed ?? 5, lit = o.lit ?? 0.7, h = (i: number, k: number) => hash3(i, k, 41, seed), snow = o.snow ?? false, glow = o.glow ?? word;
  const part = g.group(() => {
    for (let r = rows - 1; r >= 0; r--) { const m = Math.ceil(n / rows); for (let k = 0; k < m; k++) {
      const i = r * 50 + k, w = 2.6 + 1.7 * h(i, 1), d = 3, two = h(i, 2) > 0.55, H = two ? 4.1 : 2.6, x = ((k + 0.5 + (r % 2) * 0.5 - 0.25) / m - 0.5) * W + (h(i, 3) - 0.5) * 0.9, y = r * rise + (h(i, 4) - 0.5) * 0.4, z = -r * gap + (h(i, 5) - 0.5) * 1.2, gable = h(i, 6) > 0.6, yaw = (h(i, 7) - 0.5) * 0.3, rh = 1.05 + 0.45 * h(i, 8), wall = mix(B.plaster, B.wood2, h(i, 9) > 0.45 ? 0.78 : 0.12), roof = snow ? C.gofun : mix(B.roof, B.roof2, h(i, 10));
      g.group(() => {
        const s = g.begin({ kind: 'matte', color: wall, word }), X = w / 2; let v = [g.v(-X, -3, 0), g.v(X, -3, 0), g.v(X, H, 0), g.v(-X, H, 0)]; g.q(v[0], v[1], v[2], v[3]); for (const e of [-1, 1]) { v = [g.v(e * X, -3, 0), g.v(e * X, -3, -d), g.v(e * X, H, -d), g.v(e * X, H, 0)]; if (e > 0) g.q(v[0], v[1], v[2], v[3]); else g.q(v[3], v[2], v[1], v[0]); }
        if (gable) g.t(g.v(-X, H, 0), g.v(X, H, 0), g.v(0, H + rh, 0)); else for (const e of [-1, 1]) { const a = g.v(e * X, H, 0), b = g.v(e * X, H, -d), c = g.v(e * X, H + rh, -d / 2); if (e > 0) g.t(a, b, c); else g.t(b, a, c); } g.end(s);
        const R = g.begin({ kind: snow ? 'snow' : 'roof', color: roof, word }), Q = (a: V3, b: V3, c: V3, e: V3) => { const u = [a, b, c, e].map((p, q) => g.v(p[0], p[1], p[2], q === 0 || q === 3 ? 0 : 1, q < 2 ? 0 : 0.6)); g.q(u[0], u[1], u[2], u[3]); }, ov = 0.42, t = snow ? 0.3 : 0.12;
        if (gable) for (const e of [-1, 1]) { const a: V3 = [e * (X + ov), H - ov * 0.55 + t, ov], b: V3 = [e * (X + ov), H - ov * 0.55 + t, -d], c: V3 = [0, H + rh + t, -d], q: V3 = [0, H + rh + t, ov]; if (e > 0) Q(a, b, c, q); else Q(b, a, q, c); const a2: V3 = [a[0], a[1] - t, ov], q2: V3 = [0, q[1] - t, ov]; if (e > 0) Q(a2, a, q, q2); else Q(q2, q, a, a2); }
        else { const a: V3 = [-X - ov, H - ov * 0.4 + t, ov], b: V3 = [X + ov, H - ov * 0.4 + t, ov], c: V3 = [X + ov, H + rh + t, -d / 2], q: V3 = [-X - ov, H + rh + t, -d / 2]; Q(a, b, c, q); Q([a[0], a[1] - t, ov], [b[0], b[1] - t, ov], b, a); Q([b[0], b[1], -d - ov], [a[0], a[1], -d - ov], q, c); for (const e of [-1, 1]) { const u: V3 = [e * (X + ov), a[1], ov], z2: V3 = [e * (X + ov), a[1], -d - ov], p: V3 = [e * (X + ov), c[1], -d / 2]; const f = g.v(...u), l = g.v(...z2), j = g.v(...p); if (e > 0) g.t(f, l, j); else g.t(l, f, j); } } g.end(R);
        for (let j = 0; j < (two ? 3 : 2); j++) { const on = h(i * 7 + j, 11) < lit, up = j === 2, wx = up ? 0 : (j - 0.5) * w * 0.46, ww = up ? w * 0.46 : w * 0.3; g.quad([wx - ww / 2, up ? 2.75 : 1.0, 0.03], [wx + ww / 2, up ? 2.75 : 1.0, 0.03], [wx + ww / 2, up ? 3.4 : 1.9, 0.03], [wx - ww / 2, up ? 3.4 : 1.9, 0.03], on ? { kind: 'emissive', color: h(i, 12 + j) > 0.75 ? C.ember : B.glow, word: glow, line: 'thin' } : { kind: 'matte', color: mix(B.wood2, INK.sumi, 0.4), word, line: 'thin' }); }
      }).rotY(yaw).move(x, y, z);
    } }
    if (o.tower !== false) { const x = W * 0.22, y = rise * (rows - 1) * 0.7, z = -gap * (rows - 1) * 0.8, H = 8.6; g.group(() => { for (const a of [-1, 1]) for (const b of [-1, 1]) g.rod([a * 0.75, -2, b * 0.75], [a * 0.42, H, b * 0.42], 0.09, { sides: 4, kind: 'wood', color: B.wood2, word }); g.box(1.5, 0.14, 1.5, { kind: 'wood', color: B.wood2, word }).move(0, H - 1.3, 0); g.box(0.92, 0.9, 0.92, { kind: lit > 0 ? 'emissive' : 'matte', color: lit > 0 ? B.glow : B.wood2, word: glow }).move(0, H - 1.1, 0); g.cone(1.25, 0.95, { sides: 4, flat: true, kind: snow ? 'snow' : 'roof', color: snow ? C.gofun : B.roof2, word }).rotY(Math.PI / 4).move(0, H - 0.2, 0); }).move(x, y, z); }
  }, { line: 'thin', ...(o.line ? { line: o.line } : {}) });
  return built(part);
}

