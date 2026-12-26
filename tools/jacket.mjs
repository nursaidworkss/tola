// Строит куртку: node tools/jacket.mjs -> assets/jacket.bin
import { writeFileSync } from "node:fs";
const { sin, cos, abs, sqrt, min, max, hypot, PI, exp, floor, sign, pow } = Math;
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
const curve = (pts, y) => { if (y <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (y < pts[i][0]) { const t = (y - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return mix(pts[i - 1][1], pts[i][1], t * t * (3 - 2 * t) * .5 + t * .5); } return pts.at(-1)[1]; };
const puff = p => pow(abs(sin(PI * p)), .55);
// складки у строчек: мелкая гармошка по окружности
const puck = (a, p, seed) => { const e = 1 - puff(p); return e * e * .010 * sin(a * 34 + 3 * sin(a * 7 + seed) + floor(p) * 2.3) + .006 * sin(a * 11 + floor(p) * 1.9 + seed) * sin(p * 5 + a * 3); };
const ell = (x, z, w, d) => { const k = hypot(x / w, z / d), g = hypot(x / (w * w), z / (d * d)); return g < 1e-6 ? -min(w, d) : k * (k - 1) / g; };
const BP = .212;
const WT = [[-.98, .50], [-.86, .525], [-.80, .575], [-.4, .585], [.0, .60], [.35, .615], [.50, .575], [.60, .46], [.70, .315], [.80, .225]];
const DT = [[-.98, .285], [-.86, .30], [-.80, .345], [-.3, .355], [.2, .375], [.45, .33], [.62, .25], [.80, .19]];
function torso(x, y, z) {
  const a = Math.atan2(z, x), sag = .012 * sin(x * 5 + 1) + .02 * x * x, p = (y + sag + .80) / BP; let bulge = 0;
  if (y > -.81) bulge = .040 * puff(p) * (1 - ss(.55, .75, y)) + puck(a, p, 0); else bulge = .004 * sin(a * 70);
  let d = ell(x, z - .015 * sin(y * 2), curve(WT, y) + bulge, curve(DT, y) + bulge);
  d = smax(d, y - .78, .03); d = smax(d, -.97 - y, .025);
  if (z > 0) { d -= .012 * (1 - ss(.028, .046, abs(x))) * (y > -.94 ? 1 : 0); d += .016 * (1 - ss(.004, .013, abs(x))); const px = abs(x) - .335 - (y + .42) * .22, py = abs(y + .42); d += .017 * (1 - ss(.006, .030, abs(px))) * (1 - ss(.12, .17, py)); }
  const inn = ell(x, z, .43, .225); return smax(d, -max(inn, y + .80), .02);
}
const S = [.455, .455, -.01], C = [.86, .16, -.04], E = [.80, -.80, .17], NB = 30, bez = Array.from({ length: NB + 1 }, (_, i) => { const t = i / NB, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; return [0, 1, 2].map(k => a * S[k] + b * C[k] + c * E[k]); });
let LEN = 0; const acc = [0]; for (let i = 0; i < NB; i++) acc.push(LEN += hypot(...[0, 1, 2].map(k => bez[i + 1][k] - bez[i][k])));
const RS = [[0, .185], [.25, .185], [.6, .160], [.885, .137], [.90, .108], [1, .102]];
function sleeve(x, y, z) {
  x = abs(x); let best = 1e9, s = 0, cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < NB; i++) { const a = bez[i], b = bez[i + 1], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], q = cl(((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz), i ? 0 : -1, i === NB - 1 ? 2 : 1), px = a[0] + ux * q, py = a[1] + uy * q, pz = a[2] + uz * q, d = (x - px) ** 2 + (y - py) ** 2 + (z - pz) ** 2; if (d < best) { best = d; s = acc[i] + q * (acc[i + 1] - acc[i]); cx = x - px; cy = y - py; cz = z - pz; } }
  const t = s / LEN, a = Math.atan2(cz, cx + cy * .4), p = s / .178 + .15, r = curve(RS, t) + (t < .893 ? (.034 * puff(p) + puck(a, p, 2) * .8) * ss(.0, .12, t) : .0025 * sin(a * 22));
  let d = sqrt(best) - r; d = smax(d, s - LEN, .02); return smax(d, -max(sqrt(best) - .078, LEN - .10 - s), .015);
}
function collar(x, y, z) {
  const yy = y - .06 * z, a = Math.atan2(z, x), p = (yy - .655) / .165; let w = .228 + .02 * ss(.7, 1, yy) + .026 * puff(p) + puck(a, p, 4) * .7, d = ell(x, z - .02, w, w * .90);
  d = smax(d, yy - .985, .04); d = smax(d, .60 - yy, .03); if (z > 0) { d -= .008 * (1 - ss(.02, .036, abs(x))); d += .014 * (1 - ss(.004, .013, abs(x))); }
  const wedge = z > 0 ? abs(x) - max(0, (yy - .80)) * .62 : 1; return smax(d, -max(wedge, .03 - z), .03);
}
const hole = (x, y, z) => max(ell(x, z - .02, .186, .166), .70 - y);
function map(x, y, z) { let d = smin(torso(x, y, z), sleeve(x, y, z), .055); d = smin(d, collar(x, y, z), .022); return smax(d, -hole(x, y, z), .025); }
const H = .0165, B = [[-1.16, 1.16], [-1.03, 1.06], [-.52, .56]], N = B.map(b => Math.ceil((b[1] - b[0]) / H) + 1), F = new Float32Array(N[0] * N[1] * N[2]), id = (i, j, k) => i + N[0] * (j + N[1] * k);
console.time("sdf"); for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) F[id(i, j, k)] = map(B[0][0] + i * H, B[1][0] + j * H, B[2][0] + k * H); console.timeEnd("sdf");
const vi = new Int32Array(F.length).fill(-1), P = [], I = [], ED = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) ED.push([a, a | b]);
for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) {
  const c = []; let m = 0; for (let q = 0; q < 8; q++) { c[q] = F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; } if (!m || m === 255) continue; let s = [0, 0, 0], n = 0;
  for (const [a, b] of ED) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); for (let q = 0; q < 3; q++) s[q] += (a >> q & 1) + ((b >> q & 1) - (a >> q & 1)) * t; n++; }
  vi[id(i, j, k)] = P.length; P.push([B[0][0] + (i + s[0] / n) * H, B[1][0] + (j + s[1] / n) * H, B[2][0] + (k + s[2] / n) * H]);
}
const st = [1, N[0], N[0] * N[1]];
for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const o = id(i, j, k), a = F[o] < 0; for (let q = 0; q < 3; q++) { if (a === (F[o + st[q]] < 0)) continue; const u = st[(q + 1) % 3], v = st[(q + 2) % 3], A = vi[o - u - v], Bq = vi[o - v], Cq = vi[o], D = vi[o - u]; a ? I.push(A, Bq, Cq, A, Cq, D) : I.push(A, Cq, Bq, A, D, Cq); } }
console.log("verts", P.length, "tris", I.length / 3); if (P.length > 65535) throw Error("too many");
const e = .004, grad = (x, y, z) => { const g = [map(x + e, y, z) - map(x - e, y, z), map(x, y + e, z) - map(x, y - e, z), map(x, y, z + e) - map(x, y, z - e)], l = hypot(...g) || 1; return g.map(v => v / l); };
const vb = new Int16Array(P.length * 3), nb = new Int8Array(P.length * 4);
P.forEach((p, i) => { const n = grad(...p); let ao = 0; for (let q = 1; q < 6; q++) { const h = q * .035; ao += max(0, h - map(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h)) / h; } for (let q = 0; q < 3; q++) { vb[i * 3 + q] = Math.round(p[q] * 24000); nb[i * 4 + q] = Math.round(n[q] * 127); } nb[i * 4 + 3] = Math.round(cl(1 - ao / 4.2) * 127); });
// ---- нити: 160 линий по 128 точек, намотаны на куртку ----
const T = 160, M = 128, tb = new Int16Array(T * M * 4); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const ray = (f, o, d, R) => { let t = R; for (let i = 0; i < 90; i++) { const v = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); if (v < .003) break; t -= max(.002, v * .55); if (t < .03) break; } return t + .009; };
const put = (i, j, p) => { for (let q = 0; q < 3; q++) tb[(i * M + j) * 4 + q] = Math.round(p[q] * 24000); };
for (let i = 0; i < T; i++) { const r0 = rnd() * 6.283, dir = i % 2 ? 1 : -1;
  for (let j = 0; j < M; j++) { const u = j / (M - 1);
    if (i < 78) { const y0 = -.94 + 1.52 * (i + .5) / 78, y = cl(y0 + (u - .5) * .30 * dir, -.95, .66), a = r0 + u * 6.283 * 1.15, d = [cos(a), 0, sin(a)]; const t = ray(torso, [0, y, 0], d, .9); put(i, j, [d[0] * t, y, d[2] * t]); }
    else if (i < 146) { const side = i % 2 ? 1 : -1, s = cl((Math.floor((i - 78) / 2) + .5) / 34 + (u - .5) * .16 * dir, .02, .985), q = s * NB, k = min(NB - 1, q | 0), b = bez[k], c = bez[k + 1], o = [0, 1, 2].map(z => mix(b[z], c[z], q - k)); let ax = [0, 1, 2].map(z => c[z] - b[z]); const l = hypot(...ax); ax = ax.map(v => v / l); let n1 = [ax[1], -ax[0], 0]; const l1 = hypot(...n1); n1 = n1.map(v => v / l1); const n2 = [ax[1] * n1[2] - ax[2] * n1[1], ax[2] * n1[0] - ax[0] * n1[2], ax[0] * n1[1] - ax[1] * n1[0]], a = r0 + u * 6.283 * 1.3, d = [0, 1, 2].map(z => n1[z] * cos(a) + n2[z] * sin(a)), t = ray(sleeve, o, d, .32); put(i, j, [(o[0] + d[0] * t) * side, o[1] + d[1] * t, o[2] + d[2] * t]); }
    else { const y = .66 + .30 * (i - 146 + .5) / 14, a = 1.571 + (u - .5) * 6.0, d = [cos(a), 0, sin(a)], t = ray((x, y, z) => { const p = (y - .06 * z - .655) / .165, w = .228 + .02 * ss(.7, 1, y) + .026 * puff(p); return ell(x, z - .02, w, w * .9); }, [0, y, .02], d, .5); put(i, j, [d[0] * t, y, d[2] * t + .02]); } } }
const pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]), buf = a => pad(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
const out = Buffer.concat([buf(new Uint32Array([P.length, I.length, T, M])), buf(vb), buf(nb), buf(new Uint16Array(I)), buf(tb)]); writeFileSync(new URL("../assets/jacket.bin", import.meta.url), out); console.log("bytes", out.length);
// ---- быстрый снимок для проверки ----
if (process.argv[2]) { const Wd = 520, Ht = 520, img = Buffer.alloc(Wd * 3 * Ht * 3, 12); [0, .75, PI].forEach((ry, v) => { const zb = new Float32Array(Wd * Ht).fill(-9), Q = P.map((p, i) => { const c = cos(ry), s = sin(ry), x = p[0] * c + p[2] * s, z = -p[0] * s + p[2] * c, n = [nb[i * 4] / 127, nb[i * 4 + 1] / 127, nb[i * 4 + 2] / 127], nx = n[0] * c + n[2] * s, nz = -n[0] * s + n[2] * c; const L = max(0, nx * -.5 + n[1] * .6 + nz * .62), rim = pow(1 - max(0, nz), 3); return [Wd / 2 + x * 220, Ht / 2 - p[1] * 235, z, (30 + 190 * L * L + 60 * rim) * (nb[i * 4 + 3] / 127)]; });
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [Q[I[i]], Q[I[i + 1]], Q[I[i + 2]]], x0 = max(0, floor(min(a[0], b[0], c[0]))), x1 = min(Wd - 1, Math.ceil(max(a[0], b[0], c[0]))), y0 = max(0, floor(min(a[1], b[1], c[1]))), y1 = min(Ht - 1, Math.ceil(max(a[1], b[1], c[1]))), D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (abs(D) < 1e-6) continue; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const w1 = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D, w2 = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D, w0 = 1 - w1 - w2; if (w0 < -.01 || w1 < -.01 || w2 < -.01) continue; const z = w0 * a[2] + w1 * b[2] + w2 * c[2]; if (z > zb[y * Wd + x]) { zb[y * Wd + x] = z; const g = cl(w0 * a[3] + w1 * b[3] + w2 * c[3], 0, 255), o = (y * Wd * 3 + v * Wd + x) * 3; img[o] = img[o + 1] = img[o + 2] = g; } } } });
  writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6 ${Wd * 3} ${Ht} 255\n`), img])); }
