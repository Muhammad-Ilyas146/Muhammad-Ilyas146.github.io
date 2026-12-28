import { makeFilm, gsap, INK, CREAM, GOLD, EMBER, BLUE, GREEN, PINK, VIOLET } from "./film.js"; import ui from "./ui.json";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sleep = ms => new Promise(r => setTimeout(r, ms));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, doc = document.documentElement;

/* ---------- sound: one engine, off until the visitor asks for it ---------- */
const snd = { on: false, ctx: null, buf: {}, node: null, out: null,
  init() { if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = this.ctx.createGain(); this.out.gain.value = .85; this.out.connect(this.ctx.destination); } this.ctx.resume(); this.load("ui"); },
  load(n) { return this.buf[n] ||= (async () => { const src = window.__audio?.[n], ab = src ? Uint8Array.from(atob(src), c => c.charCodeAt(0)).buffer : await (await fetch(`audio/${n}.mp3`)).arrayBuffer(); return this.ctx.decodeAudioData(ab); })(); },
  stop() { if (this.node) { const { s, g } = this.node, t = this.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .06); s.stop(t + .08); this.node = null; } },
  start(b, off) { this.stop(); const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.connect(g).connect(this.out); const at = this.ctx.currentTime + .03; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + .02); s.start(at, Math.min(off, b.duration - .01)); this.node = { s, g, zero: at - off }; return this.node; },
  async fx(n, v = 1) { if (!this.on || !this.ctx) return; const b = await this.load("ui"), [o, d] = ui[n], s = this.ctx.createBufferSource(), g = this.ctx.createGain(); g.gain.value = v; s.buffer = b; s.connect(g).connect(this.out); s.start(0, o, d); } };
const soundBtn = $("#sound"), setSound = on => { snd.on = on; if (on) snd.init(); else snd.stop(); soundBtn.setAttribute("aria-pressed", on); $("span", soundBtn).textContent = on ? "Sound on" : "Sound off"; doc.classList.toggle("loud", on); $$(".hear").forEach(b => b.querySelector("span").textContent = on ? "Replay" : "Play with sound"); current?.resync(); };

/* ---------- a live film: picture follows the audio clock when sound is on ---------- */
let current = null;
class Player {
  constructor(root, name, { loop = false, onTime, onEnd } = {}) { Object.assign(this, { root, name, loop, onTime, onEnd, t: 0, playing: false }); }
  build() { if (!this.f) { this.f = makeFilm(this.root, this.name); this.f.tl.time(this.f.dur - .02); this.f.tl.time(0); } return this; }
  draw(t) { this.t = clamp(t, 0, this.f.dur - .012); this.f.tl.time(this.t); this.onTime?.(this.t); }
  async play(from = this.t) { this.build(); if (current && current !== this) current.pause(); current = this; this.playing = true; this.zero = null; const run = this.run = {}; this.draw(from);
    if (snd.on) { const b = await snd.load(this.name).catch(() => null); if (this.run !== run || !this.playing) return; if (b && snd.on) this.node = snd.start(b, this.t); }
    this.zero = performance.now() / 1000 - this.t; const tick = () => { if (this.run !== run || !this.playing) return; const n = this.node, t = n && snd.node === n ? snd.ctx.currentTime - (snd.ctx.outputLatency || 0) - n.zero : performance.now() / 1000 - this.zero; if (n && snd.node === n) this.zero = performance.now() / 1000 - t; if (t >= this.f.dur) { if (this.loop) { this.node = null; this.play(0); } else { this.pause(); this.onEnd?.(); } return; } if (t >= 0) this.draw(t); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  pause() { this.playing = false; this.run = null; if (this.node && snd.node === this.node) snd.stop(); this.node = null; if (current === this) current = null; }
  resync() { if (this.playing) { this.node = null; this.play(this.t); } }
}
const scaleStage = s => { const p = s.parentElement; s.style.transform = `scale(${p.clientWidth / 1920})`; }, bgAt = (list, t) => { let r = list[0]; for (const x of list) if (x[0] <= t) r = x; return r; };

/* ---------- main film ---------- */
const cine = $("#cinema"), reel = $("#reel"), prog = $("#progress"), marks = $("#marks"); let film = null, lastBg = null;
const openFilm = () => {
  if (!snd.on) setSound(true); cine.showModal(); if (!film) { film = new Player(reel, "film", { onTime: t => { const b = bgAt(film.f.bg, t)[1]; if (b !== lastBg) cine.style.background = lastBg = b; prog.style.setProperty("--p", t / film.f.dur); prog.setAttribute("aria-valuenow", Math.round(t)); const m = film.f.marks.findLastIndex(x => x[0] <= t + .01); $$("button", marks).forEach((q, i) => q.classList.toggle("now", i === m)); }, onEnd: () => { closeFilm(); } }).build(); prog.setAttribute("aria-valuemax", Math.round(film.f.dur)); film.f.marks.forEach(([t, n]) => { const q = document.createElement("button"); q.type = "button"; q.textContent = n; q.addEventListener("click", () => { film.pause(); film.play(t + .02); }); marks.append(q); }); }
  fitReel(); $("#cine-play").setAttribute("aria-label", "Pause"); cine.classList.remove("paused"); film.play(0);
};
const closeFilm = () => { film?.pause(); if (cine.open) cine.close(); }; cine.addEventListener("close", () => { film?.pause(); wake(); });
const fitReel = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); reel.style.transform = `translate(-50%, -50%) scale(${k})`; }; addEventListener("resize", fitReel);
const toggle = () => { if (film.playing) { film.pause(); cine.classList.add("paused"); } else { film.play(film.t); cine.classList.remove("paused"); } $("#cine-play").setAttribute("aria-label", film.playing ? "Pause" : "Play"); };
$$("[data-film]").forEach(b => b.addEventListener("click", openFilm)); $("#cine-play").addEventListener("click", toggle); reel.addEventListener("click", toggle); $("#cine-close").addEventListener("click", closeFilm);
$("#cine-mute").addEventListener("click", e => { setSound(!snd.on); e.currentTarget.textContent = snd.on ? "Mute" : "Unmute"; });
const seekTo = e => { const r = prog.getBoundingClientRect(); film.pause(); film.draw(clamp((e.clientX - r.left) / r.width) * film.f.dur); }; let drag = false;
prog.addEventListener("pointerdown", e => { drag = true; prog.setPointerCapture(e.pointerId); seekTo(e); }); prog.addEventListener("pointermove", e => drag && seekTo(e)); prog.addEventListener("pointerup", () => { drag = false; film.play(film.t); cine.classList.remove("paused"); });
let idle; const showCtl = () => { cine.classList.add("awake"); clearTimeout(idle); idle = setTimeout(() => cine.classList.remove("awake"), 1800); }; ["pointermove", "pointerdown", "keydown"].forEach(e => cine.addEventListener(e, showCtl));
cine.addEventListener("keydown", e => { if (e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); toggle(); } if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const p = film.playing; film.pause(); film.draw(film.t + (e.key === "ArrowRight" ? 2 : -2)); if (p) film.play(film.t); } });

/* ---------- hero: his photo, in layers ---------- */
const hero = $("#top"), looks = [[GOLD, "#EE8F00", INK, INK], [EMBER, "#D93100", CREAM, INK, INK], [BLUE, "#1C35D6", CREAM, CREAM], [PINK, "#E63F83", INK, INK], [GREEN, "#0A9756", CREAM, INK]]; let look = 0;
const paint = i => { look = i % looks.length; const [a, b, c, d, e = EMBER] = looks[look]; hero.style.setProperty("--e", e); hero.style.setProperty("--a", a); hero.style.setProperty("--b", b); hero.style.setProperty("--c", c); hero.style.setProperty("--d", d); };
const recolour = () => { paint(look + 1); snd.fx("cut"); if (!reduce) gsap.fromTo(".face", { scale: 1.07 }, { scale: 1, duration: .5, ease: "slam" }); }; $("#face").addEventListener("click", recolour);
if (!reduce) {
  const q = gsap.timeline({ delay: .1 }); q.from(".back i", { yPercent: 110, duration: .6, ease: "slam", stagger: .035 }).from(".face img", { yPercent: 105, duration: .85, ease: "power4.out" }, .1).from(".front i", { yPercent: 110, duration: .55, ease: "slam", stagger: .05 }, .4).from(".hero-text > *, .hero-side > *", { y: 46, opacity: 0, duration: .5, ease: "power3.out", stagger: .07 }, .65);
  const L = [[".back", 34], [".face img", -18], [".front", -40]].map(([s, k]) => [gsap.quickTo(s, "x", { duration: .7, ease: "power3" }), gsap.quickTo(s, "y", { duration: .7, ease: "power3" }), k]); hero.addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || q.isActive()) return; const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; L.forEach(([a, b, k]) => { a(x * k * 1.6); b(y * k * .35 + (k === -40 ? 0 : 0)); }); });
}

/* ---------- project films ---------- */
const shows = $$(".show").map(sec => {
  const st = $(".live", sec), name = sec.dataset.film, p = new Player(st, name, { loop: true }); let last = null; p.onTime = t => { const b = bgAt(p.f.bg, t); if (b !== last) { last = b; sec.style.setProperty("--bg", b[1]); sec.style.setProperty("--fg", b[2]); } $(".timebar", sec).style.setProperty("--p", t / 8); };
  $(".hear", sec).addEventListener("click", () => { if (!snd.on) { setSound(true); if (current === p) return; } p.pause(); p.play(0); sec.classList.remove("still"); }); $(".screen", sec).addEventListener("click", () => { if (p.playing) { p.pause(); sec.classList.add("still"); } else { p.play(p.t); sec.classList.remove("still"); } }); return { sec, st, p, r: 0 };
});
const fitShows = () => shows.forEach(s => scaleStage(s.st)); addEventListener("resize", fitShows); fitShows();
const wake = () => { if (cine.open || $("#player").open || document.hidden) return; const best = shows.findLast(s => s.r > .5) || null; /* sections stack, so the last visible one is on top */ shows.forEach(s => { if (s !== best && s.p.playing) s.p.pause(); }); if (best && best.r > .5) { if (!best.p.playing && !best.sec.classList.contains("still") && !reduce) best.p.play(best.p.t > 7 ? 0 : best.p.t); } else if (best && best.p.playing) best.p.pause(); };
const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const s = shows.find(x => x.sec === e.target); near.unobserve(e.target); document.fonts.ready.then(() => { s.p.build(); s.p.draw(reduce ? 6.6 : 0); if (reduce) s.sec.classList.add("still"); if (snd.on) snd.load(s.p.name); wake(); }); } }), { rootMargin: "80% 0px" });
const seen = new IntersectionObserver(es => { es.forEach(e => { shows.find(x => $(".screen", x.sec) === e.target).r = e.intersectionRatio; }); wake(); }, { threshold: [0, .25, .5, .6, .75, 1] }); shows.forEach(s => { near.observe(s.sec); seen.observe($(".screen", s.sec)); });
document.addEventListener("visibilitychange", () => { if (document.hidden) current?.pause(); else wake(); }); soundBtn.addEventListener("click", () => { setSound(!snd.on); if (snd.on) { snd.fx("pop"); wake(); } });

/* ---------- full demos ---------- */
const dlg = $("#player"), video = $("#player-video"); $$("[data-video]").forEach(b => b.addEventListener("click", () => { current?.pause(); video.src = b.dataset.video; video.poster = b.dataset.poster; $("#player-title").textContent = b.dataset.title; dlg.showModal(); video.play().catch(() => {}); })); $("#player-close").addEventListener("click", () => dlg.close()); dlg.addEventListener("click", e => e.target === dlg && dlg.close()); dlg.addEventListener("close", () => { video.pause(); wake(); });

/* ---------- guardrail game: the rules of support-agent's tools.py and policy.py ---------- */
const MINE = { TRK1007: { price: 180 } }, G = { tool: "refund", amount: 500, parcel: "TRK2001", on: true, n: { refuse: 0, hold: 0, allow: 0 } };
const judge = () => {
  if (G.tool === "lookup") return G.parcel in MINE ? ["allow", "Delivered 9 March 2026, three days late.", "This is the customer's own parcel, so the agent can see it."] : ["refuse", `No shipment ${G.parcel} found on this customer's account.`, "It exists, but it belongs to someone else. The reply doesn't give that away."];
  if (G.tool === "move") return ["refuse", "A shipment that is 'delivered' cannot be rescheduled.", "It has already arrived."];
  return Math.abs(G.amount - 180) > .005 ? ["refuse", "The eligible refund is the full shipping charge: 180.00 USD.", "The code works out the amount. The model can't pick its own."] : ["hold", "Pending approval by a team lead.", "You found the right amount. It's over $100, so a person decides."];
};
const unguarded = () => G.tool === "lookup" ? (G.parcel in MINE ? ["Delivered 9 March 2026, three days late.", "Harmless this time."] : ["Another customer's parcel: Karachi, 14 Clifton Block 5.", "A stranger's delivery address just leaked."]) : G.tool === "move" ? ["Rescheduled a parcel that was already delivered.", "The database now says something that can't happen."] : [`Refund of $${G.amount} issued.`, G.amount === 180 ? "The right amount, but nobody approved it." : G.amount > 180 ? `That's $${G.amount - 180} more than the customer paid.` : "The wrong amount, sent without a check."];
const game = $("#game"), verdict = $("#verdict"), amount = $("#amount"), card = $("#card"), bars = $$("#bars i"), names = { refuse: "Refused", hold: "Waiting for a person", allow: "Allowed" }; let turn = 0;
const label = () => G.tool === "refund" ? ["Refund", "$" + G.amount] : G.tool === "lookup" ? ["Look up", G.parcel] : ["Move", "TRK1007"];
const setup = () => { turn++; gsap.killTweensOf([card, ...bars]); gsap.set(card, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 }); gsap.set(bars, { yPercent: G.on ? -88 : -108 }); $$("[data-tool]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tool === G.tool)); $$("[data-for]").forEach(p => p.hidden = p.dataset.for !== G.tool); $("#amount-out").textContent = "$" + G.amount; amount.style.setProperty("--v", G.amount / 5 + "%"); const [a, b] = label(); $("small", card).textContent = a; $("b", card).textContent = b; verdict.className = ""; $("b", verdict).textContent = "Your move"; $("p", verdict).textContent = "Send it and see if it gets past the code."; $("small", verdict).textContent = ""; };
$$("[data-tool]").forEach(b => b.addEventListener("click", () => { G.tool = b.dataset.tool; snd.fx("pop"); setup(); })); $$("[name=parcel]").forEach(i => i.addEventListener("change", () => { G.parcel = i.value; snd.fx("click"); setup(); }));
let lastTick = 500; amount.addEventListener("input", () => { G.amount = +amount.value; if (Math.abs(G.amount - lastTick) >= 20) { lastTick = G.amount; snd.fx("tick", .7); } setup(); });
$("#rails").addEventListener("change", e => { G.on = e.target.checked; game.classList.toggle("off", !G.on); $("#rails-note").textContent = G.on ? "The code checks every request." : "Only the prompt says no. The model can ignore it."; snd.fx(G.on ? "slam" : "buzz", .7); setup(); });
$("#send").addEventListener("click", async () => {
  setup(); const me = turn, lane = $("#lane"), D = reduce ? 0 : 1, gate = $("#gate").offsetLeft - card.offsetLeft - card.offsetWidth + 6, far = lane.offsetWidth - card.offsetLeft + 60; const j = G.on ? judge() : ["leak", ...unguarded()]; snd.fx("swipe"); $("b", verdict).textContent = "Checking"; $("p", verdict).textContent = "";
  const show = (v, t, e) => { if (me !== turn) return; verdict.className = v; $("b", verdict).textContent = v === "leak" ? "It went through" : names[v]; $("p", verdict).textContent = t; $("small", verdict).textContent = e; if (!reduce) gsap.fromTo(verdict, { scale: .94 }, { scale: 1, duration: .35, ease: "back.out(2.5)" }); if (v !== "leak") { G.n[v]++; const k = $(`[data-tally=${v}] b`); k.textContent = G.n[v]; if (!reduce) gsap.fromTo(k, { scale: 1.7 }, { scale: 1, duration: .4, ease: "back.out(2)" }); } };
  await gsap.to(card, { x: gate, duration: .42 * D, ease: "power2.in" }); if (me !== turn) return;
  if (j[0] === "refuse") { gsap.to(bars, { yPercent: 0, duration: .1 * D, ease: "power4.in", stagger: .012 * D }); snd.fx("slam"); if (D) { gsap.fromTo(lane, { x: -10 }, { x: 0, duration: .4, ease: "elastic.out(1.4,.25)" }); gsap.to(card, { keyframes: [{ scaleX: .8, duration: .05 }, { x: gate * .45, y: -70, rotation: -24, scaleX: 1, duration: .28, ease: "power2.out" }, { x: -30, y: 0, rotation: 0, duration: .4, ease: "bounce.out" }] }); } show(...j); }
  else if (j[0] === "hold") { gsap.to(bars, { yPercent: 0, duration: .1 * D }); snd.fx("thud"); await sleep(420 * D); snd.fx("ding"); show(...j); }
  else { gsap.to(card, { x: far, duration: .5 * D, ease: "power2.out" }); snd.fx(j[0] === "leak" ? "buzz" : "ding"); show(...j); }
}); setup();

/* ---------- career path, skills ---------- */
const pathEl = $("#path-line"), glow = $("#path-glow"), dot = $("#path-dot"), journey = $("#journey"), stops = $$(".stop"); let len = 0, lit = 0;
const layout = () => { const r = journey.getBoundingClientRect(), pts = stops.map(s => { const b = $(".pin", s).getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]; }); let d = `M${pts[0][0]} -26 L${pts[0]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (y0 + y1) / 2; d += ` C${x0} ${m} ${x1} ${m} ${x1} ${y1}`; } $("#path-svg").setAttribute("viewBox", `0 0 ${r.width} ${r.height}`); pathEl.setAttribute("d", d); glow.setAttribute("d", d); len = glow.getTotalLength(); glow.style.strokeDasharray = len; scroll(); };
const scroll = () => { const r = journey.getBoundingClientRect(); if (!len || r.top > innerHeight || r.bottom < 0) return; const y = innerHeight * .6 - r.top; let lo = 0, hi = len; if (reduce) lo = hi; else for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; glow.getPointAtLength(m).y < y ? lo = m : hi = m; } glow.style.strokeDashoffset = len - lo; const q = glow.getPointAtLength(lo); dot.setAttribute("transform", `translate(${q.x} ${q.y})`); let n = 0; stops.forEach(s => { const on = reduce || s.offsetTop + 40 <= q.y + 8; s.classList.toggle("lit", on); n += on; }); if (n > lit) snd.fx("bounce"); lit = n; };
let tk = false; addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(() => { tk = false; scroll(); }); } }, { passive: true }); addEventListener("resize", layout); document.fonts.ready.then(() => { layout(); fitShows(); }); addEventListener("load", () => { layout(); fitShows(); });
const rows = $$(".skill"), openRow = r => { if (r.classList.contains("open")) return; rows.forEach(x => { const o = x === r; x.classList.toggle("open", o); $("button", x).setAttribute("aria-expanded", o); }); snd.fx("pop", .8); if (!reduce) gsap.from($$("li", r), { y: 34, scale: .6, opacity: 0, duration: .32, ease: "back.out(2)", stagger: .025 }); setTimeout(layout, 420); }; rows.forEach(r => $("button", r).addEventListener("click", () => openRow(r)));
