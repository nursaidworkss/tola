(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], url = new URLSearchParams(location.search), S = window.SCENE, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const store = { get(k) { try { return localStorage[k]; } catch { } }, set(k, v) { try { localStorage[k] = v; } catch { } } };
  let lang = url.get("lang") || store.get("tola_lang") || "ru"; if (lang !== "en") lang = "ru"; const L = (r, u) => lang === "en" ? u : r;
  let sec = "hero", woven = true, colorI = 0, fit = 0, spin = 0; const windR = $("#windR"), matR = $("#matR"), chR = $("#chR"), SZ = ["S", "M", "L", "XL", "XXL"];
  const sizeI = () => { const c = +chR.value; return Math.min(4, [94, 100, 106, 112].filter(x => c > x).length + fit); };

  // ---- положение куртки для каждого раздела ----
  const want = () => {
    const wide = innerWidth > 820, w = windR.value / 100, k = 1 + (sizeI() - 1) * .055;
    return {
      hero: { x: 0, y: wide ? -.02 : .12, s: wide ? 1.62 : 1.38, ry: -.38, m: +woven, r: +woven, w: .12, t: 1, d: 1 },
      wind: { x: wide ? .44 : 0, y: wide ? -.02 : .36, s: wide ? 1.6 : 1.28, ry: -.75, m: 1, r: 1, w: .2 + w * .8, t: 0, d: .8 + w * .5 },
      thread: { x: wide ? -.44 : 0, y: wide ? -.02 : .36, s: wide ? 1.75 : 1.2, ry: .55, m: 1, r: matR.value / 100, w: .1, t: 0, d: .55 },
      color: { x: 0, y: .03, s: wide ? 1.55 : 1.2, ry: -.3, m: 1, r: 1, w: .12, t: 0, d: 1 },
      size: { x: wide ? .44 : 0, y: wide ? -.02 : .40, s: (wide ? 1.42 : .98) * k, ry: -.45, m: 1, r: 1, w: .1, t: 0, d: .5 },
      end: { x: 0, y: 0, s: 1.6, ry: .8, m: 0, r: 0, w: .1, t: 0, d: .6 }
    }[sec];
  };
  let tm = 0;
  S.onframe = dt => {
    const w = want(), c = S.cur, g = S.goal; tm += still ? 0 : dt; Object.assign(g, w); g.ry += Math.sin(tm * .45) * .13 + spin;
    // сначала нити, потом ткань; распускается в обратном порядке
    g.r = w.r > c.r && c.m < .93 ? c.r : w.r; g.m = w.m < c.m && c.r > .04 ? c.m : w.m;
    if (!drag) { S.drag += vel * dt; vel *= Math.exp(-dt * 2.4); if (Math.abs(vel) < .05) S.drag *= Math.exp(-dt * (sec === "color" || sec === "hero" ? .25 : 1.4)); }
  };

  // ---- вращение рукой ----
  let drag = null, vel = 0;
  addEventListener("pointerdown", e => { if (e.button || e.target.closest("a,button,input,label")) return; drag = { x: e.clientX, t: e.timeStamp }; vel = 0; });
  addEventListener("pointermove", e => { if (!drag) return; if (!e.buttons) { drag = null; return; } const dx = e.clientX - drag.x, k = 5.2 / Math.min(innerWidth, 1100); S.drag += dx * k; vel = Math.max(-7, Math.min(7, dx * k / Math.max(.008, (e.timeStamp - drag.t) / 1000))); drag.x = e.clientX; drag.t = e.timeStamp; S.redraw?.(); if (e.pointerType === "mouse") getSelection()?.removeAllRanges(); });
  for (const n of ["pointerup", "pointercancel", "blur"]) addEventListener(n, () => { drag = null; });

  // ---- какой раздел на экране ----
  const secs = $$("section"), links = $$("nav a"); const look = () => { const y = innerHeight * .5; for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y && sec !== s.dataset.s) { sec = s.dataset.s; links.forEach(a => a.setAttribute("aria-current", a.hash === "#" + s.id)); S.redraw?.(); } } }; addEventListener("scroll", look, { passive: true }); addEventListener("resize", look);

  // ---- управление ----
  const fill = r => r.style.setProperty("--v", (r.value - r.min) / (r.max - r.min) * 100 + "%");
  function ui() {
    [windR, matR, chR].forEach(fill); $("#windO").textContent = L(["штиль", "ветер", "сильный ветер", "шторм"], ["calm", "windy", "strong wind", "storm"])[Math.min(3, windR.value / 26 | 0)];
    $("#matO").textContent = +matR.value === 0 ? L("одни нити", "threads only") : +matR.value === 100 ? L("готовая куртка", "finished jacket") : matR.value + "%"; $("#chO").textContent = chR.value + L(" см", " cm"); $("#sz").textContent = SZ[sizeI()];
    const b = $("#weave"); b.textContent = woven ? L("Распустить на нити", "Unravel into threads") : L("Соткать обратно", "Weave it back"); b.setAttribute("aria-pressed", !woven); $$(".seg button").forEach(x => x.setAttribute("aria-pressed", +x.dataset.f === fit)); S.redraw?.();
  }
  [windR, matR, chR].forEach(r => r.oninput = ui); $("#weave").onclick = () => { woven = !woven; ui(); }; $$(".seg button").forEach(b => b.onclick = () => { fit = +b.dataset.f; ui(); });
  const css = k => `rgb(${k.map(v => Math.round(255 * Math.min(1, v * 1.5 + .03) ** (1 / 2.2))).join()})`;
  TOLA.colors.forEach((c, i) => { const b = document.createElement("button"), d = document.createElement("i"), t = document.createElement("span"); b.type = "button"; b.style.cssText = `--c:${c.a};--k:${css(c.k)};--h:${css(c.k.map(v => v * 2 + .12))}`; b.append(d, t); b.onclick = () => paint(i, true); $(".sw").append(b); });
  function paint(i, turn) { if (turn && i !== colorI && !still) spin -= 6.2832; colorI = i; document.documentElement.style.setProperty("--a", TOLA.colors[i].a); S.color(TOLA.colors[i]); $$(".sw button").forEach((b, k) => b.setAttribute("aria-pressed", k === i)); store.set("tola_color", TOLA.colors[i].id); S.redraw?.(); }
  paint(Math.max(0, TOLA.colors.findIndex(c => c.id === (url.get("color") || store.get("tola_color")))));

  // ---- язык ----
  const tr = $$("[data-en]").map(e => [e, e.textContent, e.dataset.en]);
  function setLang(l) { lang = l; store.set("tola_lang", l); document.documentElement.lang = l; document.title = L("TOLA: куртка из нитей света", "TOLA: a jacket woven from light"); tr.forEach(([e, r, u]) => { e.textContent = L(r, u); }); $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === l)); $$(".sw span").forEach((s, i) => { s.textContent = L(TOLA.colors[i].ru, TOLA.colors[i].en); }); $("#tg").href = `https://t.me/${TOLA.telegram}?text=${encodeURIComponent(L("Здравствуйте! Хочу такую страницу для своей одежды.", "Hello! I would like a page like this for my clothes."))}`; ui(); }
  $$("[data-lang]").forEach(b => b.onclick = () => setLang(b.dataset.lang)); setLang(lang); look();
  S.ready?.catch(() => { $("#scene").style.visibility = "visible"; });
  if (!S.ok) $("#weave").hidden = true;
})();
