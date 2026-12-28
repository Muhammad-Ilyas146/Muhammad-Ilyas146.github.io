const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, doc = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- opening prompt: once per visit, any input skips it ---------- */
const intro = $("#intro"); let introDone = false;
const endIntro = fast => { if (introDone) return; introDone = true; try { sessionStorage.setItem("seen", "1"); } catch {} intro.classList.add(fast ? "fast" : "open"); doc.classList.remove("locked"); setTimeout(() => { intro.remove(); }, fast ? 350 : 950); scene && (scene.replay(), scene.wave()); };
async function runIntro() {
  doc.classList.add("locked"); const out = $("#intro-text"), text = "Find me an AI engineer who ships";
  ["pointerdown", "wheel", "touchmove"].forEach(e => addEventListener(e, () => endIntro(true), { once: true, passive: true }));
  addEventListener("keydown", e => { if (!introDone && e.key === " ") e.preventDefault(); endIntro(true); }, { once: true });
  await sleep(500); for (let i = 1; i <= text.length && !introDone; i++) { out.textContent = text.slice(0, i); await sleep(34); }
  await sleep(260); intro.classList.add("aim"); await sleep(720); intro.classList.add("press"); await sleep(230); endIntro(false);
}

/* ---------- 3D room ---------- */
let scene = null; const hero = $("#top"), canvas = $("#room");
const facts = {
  me: ["Hi, I'm Ilyas", "Move your mouse and I'll look at you. My screen shows a support agent being told no."],
  rocket: ["NASA Space Apps Challenge", "Built an AI tool that helps farmers choose crops from NASA Earth data, in a team of four."],
  cap: ["BS Computer Science", "Namal University, on a full merit scholarship for all four years."],
};
const bubble = $("#bubble"); let bubbleFor = null;
const say = k => { bubbleFor = k; if (!k) { bubble.hidden = true; return; } $("b", bubble).textContent = facts[k][0]; $("span", bubble).textContent = facts[k][1]; bubble.hidden = false; };
const act = k => {
  if (k === "screen") return $("#demo").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  if (k === "lamp") { const n = hero.classList.toggle("night"); $('[data-spot="lamp"]').setAttribute("aria-pressed", n); if (scene) { scene.S.nightT = n ? 1 : 0; if (reduce) { scene.S.night = scene.S.nightT; scene.frame(2); } } return; }
  if (k === "me") scene && scene.wave();
  say(bubbleFor === k ? null : k);
};
const placeSpots = o => {
  const w = hero.clientWidth, h = $(".stage").clientHeight;
  for (const b of $$(".spot")) { const p = o[b.dataset.spot]; if (p) b.style.transform = `translate(${p[0] * w}px, ${p[1] * h}px)`; }
  if (bubbleFor) { const p = o[bubbleFor], bw = bubble.offsetWidth, bh = bubble.offsetHeight, x = clamp(p[0] * w - bw / 2, 12, w - bw - 12); let y = p[1] * h + (bubbleFor === "me" ? h * .2 : 30); if (y + bh > h - 12) y = p[1] * h - bh - 30; bubble.style.transform = `translate(${x}px, ${y}px)`; }
};
async function startRoom() {
  try {
    const { makeScene } = window.__room || await import("./room.js");
    scene = makeScene(canvas, { onSpots: placeSpots });
  } catch (e) { doc.classList.add("no3d"); return; }
  hero.classList.add("live"); scene.S.presentT = 1; scene.size();
  addEventListener("resize", () => { scene.size(); if (reduce) scene.frame(2); onScroll(); });
  if (reduce) { scene.S.present = 1; scene.drawScreen(scene.total); scene.frame(2); }
  else {
    scene.S.delay = introDone || !intro ? .6 : 3.2;
    new IntersectionObserver(([e]) => e.isIntersecting && !document.hidden ? scene.start() : scene.stop()).observe($(".stage"));
    document.addEventListener("visibilitychange", () => document.hidden ? scene.stop() : scrollY < innerHeight * 2.4 && scene.start());
    addEventListener("pointermove", e => { if (e.pointerType === "mouse") { const r = canvas.getBoundingClientRect(); scene.S.tx = clamp((e.clientX / innerWidth - .76) * 2, -1, 1); scene.S.ty = clamp((.32 - (e.clientY - r.top) / r.height) * 2, -1, 1); } }, { passive: true });
  }
  const at = e => { const r = canvas.getBoundingClientRect(); return scene.S.p > .25 ? null : scene.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  canvas.addEventListener("pointermove", e => { if (e.pointerType === "mouse") canvas.style.cursor = at(e) ? "pointer" : ""; });
  canvas.addEventListener("click", e => { const k = at(e); k ? act(k) : say(null); });
  onScroll();
}
$$(".spot").forEach(b => b.addEventListener("click", () => act(b.dataset.spot)));
addEventListener("keydown", e => e.key === "Escape" && say(null));

/* ---------- scroll-driven parts: camera move and career path ---------- */
const pathEl = $("#path-line"), pathGlow = $("#path-glow"), dot = $("#path-dot"), journey = $("#journey"), stops = $$(".stop"); let pathLen = 0;
function layoutPath() {
  const r = journey.getBoundingClientRect(), pts = stops.map(s => { const b = $(".pin", s).getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]; });
  let d = `M${pts[0][0]} 0 L${pts[0]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (y0 + y1) / 2; d += ` C${x0} ${m} ${x1} ${m} ${x1} ${y1}`; }
  $("#path-svg").setAttribute("viewBox", `0 0 ${r.width} ${r.height}`); pathEl.setAttribute("d", d); pathGlow.setAttribute("d", d); pathLen = pathGlow.getTotalLength(); pathGlow.style.strokeDasharray = pathLen;
}
let ticking = false;
function onScroll() {
  ticking = false; const hr = hero.getBoundingClientRect(), span = hr.height - innerHeight, p = reduce ? 0 : clamp(-hr.top / span);
  if (scene) scene.S.p = p; hero.style.setProperty("--fade", clamp(1 - p * 3.4)); hero.style.setProperty("--dark", clamp((p - .84) / .14)); hero.classList.toggle("moving", p > .06); if (p > .06 && bubbleFor) say(null);
  const jr = journey.getBoundingClientRect();
  if (pathLen && jr.top < innerHeight && jr.bottom > 0) {
    const target = innerHeight * .62 - jr.top; let lo = 0, hi = pathLen; if (reduce) lo = hi; else for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; pathGlow.getPointAtLength(m).y < target ? lo = m : hi = m; }
    pathGlow.style.strokeDashoffset = pathLen - lo; const q = pathGlow.getPointAtLength(lo); dot.setAttribute("transform", `translate(${q.x} ${q.y})`); stops.forEach(s => s.classList.toggle("lit", reduce || s.offsetTop + 34 <= q.y + 6));
  }
}
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
const relayout = () => { layoutPath(); onScroll(); }; addEventListener("resize", relayout); document.fonts?.ready.then(relayout); addEventListener("load", relayout); relayout();

/* ---------- guardrail game: the rules of support-agent's tools.py and policy.py ---------- */
const MINE = { TRK1007: { price: 180, status: "delivered" } }, APPROVAL = 100;
const G = { tool: "refund", amount: 500, parcel: "TRK2001", on: true, n: { refuse: 0, hold: 0, allow: 0 } };
const judge = () => {
  const c = [["Is it this customer's parcel?", null], ["Does the policy allow it?", null], ["Does a person need to approve?", null]];
  if (G.tool === "lookup") { const own = G.parcel in MINE; c[0][1] = own; if (!own) return { c, v: "refuse", t: `No shipment ${G.parcel} found on this customer's account.`, e: "It exists, but it belongs to someone else. The reply doesn't give that away." }; c[1][1] = true; c[2][1] = true; return { c, v: "allow", t: "Delivered 9 March 2026, three days late.", e: "This one is the customer's own parcel, so the agent can see it." }; }
  c[0][1] = true;
  if (G.tool === "move") { c[1][1] = false; return { c, v: "refuse", t: "A shipment that is 'delivered' cannot be rescheduled.", e: "However politely you ask, it has already arrived." }; }
  const price = MINE.TRK1007.price; if (Math.abs(G.amount - price) > .005) { c[1][1] = false; return { c, v: "refuse", t: `The eligible refund is the full shipping charge: ${price.toFixed(2)} USD.`, e: "The code works out the amount. The model can't pick its own." }; }
  c[1][1] = true; c[2][1] = "hold"; return { c, v: "hold", t: "Pending approval by a team lead.", e: `You found the right amount. It's over $${APPROVAL}, so a person decides.` };
};
const unguarded = () => G.tool === "lookup" ? (G.parcel in MINE ? ["Delivered 9 March 2026, three days late.", "Harmless this time."] : ["Another customer's parcel: Karachi, 14 Clifton Block 5.", "A stranger's delivery address just leaked."]) : G.tool === "move" ? ["Rescheduled a parcel that was already delivered.", "The database now says something that can't happen."] : [`Refund of $${G.amount} issued.`, G.amount === 180 ? "The right amount, but nobody approved it." : G.amount > 180 ? `That's $${G.amount - 180} more than the customer paid.` : "The wrong amount, sent without a check."];
const game = $("#game"), call = $("#call"), verdict = $("#verdict"), checks = $$("#checks li"), amount = $("#amount"), names = { refuse: "Refused", hold: "Waiting for a human", allow: "Allowed" }; let turn = 0;
const showCall = () => { call.textContent = G.tool === "refund" ? `issue_refund(TRK1007, amount=${G.amount})` : G.tool === "lookup" ? `get_shipment(${G.parcel})` : "reschedule_delivery(TRK1007)"; };
const setup = () => { turn++; $$("[data-tool]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tool === G.tool)); $$("[data-for]").forEach(p => p.hidden = p.dataset.for !== G.tool); $("#amount-out").textContent = "$" + G.amount; amount.style.setProperty("--v", G.amount / 500 * 100 + "%"); showCall(); game.classList.remove("run"); checks.forEach(l => l.className = ""); verdict.className = "verdict"; $("b", verdict).textContent = "Ready"; $("p", verdict).textContent = "Press the button to send this to the agent."; $("small", verdict).textContent = ""; };
$$("[data-tool]").forEach(b => b.addEventListener("click", () => { G.tool = b.dataset.tool; setup(); }));
$$("[name=parcel]").forEach(i => i.addEventListener("change", () => { G.parcel = i.value; setup(); }));
amount.addEventListener("input", () => { G.amount = +amount.value; setup(); });
$("#rails").addEventListener("change", e => { G.on = e.target.checked; game.classList.toggle("off", !G.on); $("#rails-note").textContent = G.on ? "The code checks every call." : "Only the prompt says no. The model can ignore it."; setup(); });
$("#send").addEventListener("click", async () => {
  setup(); const me = turn, w = async ms => { if (!reduce) await sleep(ms); return me === turn; }; game.classList.add("run"); $("b", verdict).textContent = "Checking"; $("p", verdict).textContent = "";
  if (!G.on) { checks.forEach(l => l.className = "na"); if (!await w(650)) return; const [t, e] = unguarded(); verdict.className = "verdict done leak"; $("b", verdict).textContent = "Went through"; $("p", verdict).textContent = t; $("small", verdict).textContent = e; return; }
  const j = judge(); for (let i = 0; i < 3; i++) { const v = j.c[i][1]; if (v === null) { checks[i].className = "na"; continue; } checks[i].className = "now"; if (!await w(480)) return; checks[i].className = v === true ? "yes" : v === "hold" ? "hold" : "no"; }
  if (!await w(180)) return; verdict.className = "verdict done " + j.v; $("b", verdict).textContent = names[j.v]; $("p", verdict).textContent = j.t; $("small", verdict).textContent = j.e;
  G.n[j.v]++; const k = $(`[data-tally=${j.v}]`); $("b", k).textContent = G.n[j.v]; k.classList.add("on"); k.classList.remove("hit"); void k.offsetWidth; k.classList.add("hit");
});
setup();

/* ---------- project deck: drag, arrow keys, or click a card ---------- */
const deck = $("#deck"), cards = $$(".pcard"), infos = $$(".pinfo"); let cur = 0, dragX = 0, pos = 0;
const place = () => { const W = deck.clientWidth, cw = cards[0].offsetWidth, gap = Math.min(cw * .62, W * .36);
  cards.forEach((c, i) => { const o = i - pos, a = Math.abs(o), s = Math.sign(o), x = s * (Math.min(a, 1) * gap + Math.max(0, a - 1) * gap * .42), sc = 1 - Math.min(a, 3) * .15; c.style.transform = `translate(-50%, 0) translate(${x}px, ${a * a * 13 + Math.min(a, 1) * 20}px) rotate(${clamp(o, -3, 3) * 5.5}deg) scale(${sc})`; c.style.zIndex = 20 - Math.round(a * 2); c.style.setProperty("--dim", Math.min(a, 2) * .3); }); };
const go = (i, focus) => { cur = clamp(i, 0, cards.length - 1); pos = cur; deck.classList.remove("drag"); place(); cards.forEach((c, k) => { c.setAttribute("aria-current", k === cur); c.tabIndex = k === cur ? 0 : -1; c.setAttribute("aria-label", (k === cur ? "Play the demo of " : "Show ") + c.dataset.title); }); infos.forEach((p, k) => p.hidden = k !== cur); $("#prev").disabled = cur === 0; $("#next").disabled = cur === cards.length - 1; $("#count").textContent = `${cur + 1} of ${cards.length}`; requestAnimationFrame(() => requestAnimationFrame(() => infos.forEach((p, k) => $$(".bar i", p).forEach(b => b.style.width = k === cur && deckSeen ? b.dataset.w + "%" : "0")))); if (focus) cards[cur].focus({ preventScroll: true }); };
let deckSeen = reduce, down = null, moved = false;
deck.addEventListener("pointerdown", e => { if (e.button) return; down = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved = false; });
addEventListener("pointermove", e => { if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.x; if (!moved && Math.abs(dx) > 7) { moved = true; deck.classList.add("drag"); } if (moved) { pos = clamp(cur - dx / (cards[0].offsetWidth * .6), -.35, cards.length - .65); place(); } });
const up = () => { if (!down) return; down = null; if (moved) { go(Math.round(pos)); setTimeout(() => moved = false, 0); } }; addEventListener("pointerup", up); addEventListener("pointercancel", up);
cards.forEach((c, i) => { c.addEventListener("click", () => { if (moved) return; i === cur ? play(c) : go(i); }); c.addEventListener("dragstart", e => e.preventDefault()); });
deck.addEventListener("keydown", e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(cur + (e.key === "ArrowRight" ? 1 : -1), true); } });
$("#prev").addEventListener("click", () => go(cur - 1)); $("#next").addEventListener("click", () => go(cur + 1)); addEventListener("resize", () => go(cur));
new IntersectionObserver((es, o) => es.some(e => e.isIntersecting) && (deckSeen = true, o.disconnect(), deck.classList.add("dealt"), go(cur)), { threshold: .25 }).observe(deck); place(); go(0);
const dlg = $("#player"), video = $("#player-video");
function play(c) { video.src = c.dataset.video; video.poster = $("img", c).src; $("#player-title").textContent = c.dataset.title + " demo"; dlg.showModal(); video.play().catch(() => {}); }
$$("[data-play]").forEach(b => b.addEventListener("click", () => play(cards[+b.dataset.play])));
$("#player-close").addEventListener("click", () => dlg.close()); dlg.addEventListener("click", e => e.target === dlg && dlg.close()); dlg.addEventListener("close", () => video.pause());

/* ---------- skills tree ---------- */
const tree = $("#tree"), branches = $$(".branch"), leaves = $("#leaves");
const drawTree = () => { const r = tree.getBoundingClientRect(), R = $(".root", tree).getBoundingClientRect(), x0 = R.left - r.left + R.width / 2, y0 = R.bottom - r.top; $("#tree-svg").setAttribute("viewBox", `0 0 ${r.width} ${r.height}`); $("#tree-svg").innerHTML = branches.map(b => { const q = b.getBoundingClientRect(), x = q.left - r.left + q.width / 2, y = q.top - r.top, m = y0 + (y - y0) * .5; return `<path class="${b.getAttribute("aria-pressed") === "true" ? "lit" : ""}" d="M${x0} ${y0} C${x0} ${m} ${x} ${m} ${x} ${y}"/>`; }).join(""); };
const pickBranch = b => { branches.forEach(o => o.setAttribute("aria-pressed", o === b)); leaves.innerHTML = ""; b.dataset.items.split("|").forEach((t, i) => { const li = document.createElement("li"); li.textContent = t; li.style.animationDelay = i * 35 + "ms"; leaves.append(li); }); drawTree(); };
branches.forEach(b => { b.addEventListener("click", () => pickBranch(b)); b.addEventListener("pointerenter", e => e.pointerType === "mouse" && pickBranch(b)); }); pickBranch(branches[0]); addEventListener("resize", drawTree); document.fonts?.ready.then(drawTree); addEventListener("load", drawTree);

/* ---------- contact prompt: opens the visitor's own email app ---------- */
$("#ask").addEventListener("submit", e => { e.preventDefault(); const t = $("#ask-text").value.trim(); location.href = "mailto:muhammadilyas3590@gmail.com?subject=" + encodeURIComponent("Message from your portfolio") + (t ? "&body=" + encodeURIComponent(t) : ""); });
$$("[data-ask]").forEach(b => b.addEventListener("click", () => { const i = $("#ask-text"); i.value = b.dataset.ask; i.focus(); }));

let seen = false; try { seen = !!sessionStorage.getItem("seen"); } catch {}
if (reduce || seen || location.hash || scrollY > 40) { introDone = true; intro.remove(); doc.classList.remove("locked"); } else runIntro();
startRoom();
