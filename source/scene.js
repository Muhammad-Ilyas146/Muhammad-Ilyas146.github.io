import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { makeFigure, clay, mesh, box, grp } from "./figure.js";

const DAY = new T.Color("#F2A71B"), NIGHT = new T.Color("#2A1A0E");
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);

export function makeScene(canvas, { still = false, transparent = false, onSpots } = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: transparent, preserveDrawingBuffer: still, powerPreference: "high-performance" });
  let dpr = Math.min(devicePixelRatio || 1, 1.75); r.setPixelRatio(dpr);
  r.shadowMap.enabled = true; r.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene(), bg = DAY.clone(); if (!transparent) scene.background = bg;
  const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5;
  const cam = new T.PerspectiveCamera(30, 1, .05, 60);

  const key = new T.DirectionalLight("#FFF0D6", 2.5); key.position.set(-2.6, 5, 4.6); key.target.position.set(1.2, .8, 0); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.normalBias = .025; Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 14 }); scene.add(key, key.target);

  // one marigold sweep: floor curving into wall
  const wallM = new T.MeshStandardMaterial({ color: DAY, roughness: .95, side: T.DoubleSide });
  if (!transparent) {
    const pts = []; pts.push([9, 0]); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pts.push([-.75 - Math.sin(a) * .7, .7 - Math.cos(a) * .7]); } pts.push([-1.45, 16]);
    const W = 34, v = [], ix = []; pts.forEach(([z, y]) => v.push(-W / 2, y, z, W / 2, y, z)); for (let i = 0; i < pts.length - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, wallM); m.receiveShadow = true; scene.add(m);
  }

  const room = grp(scene), gold = clay("#F0A020"), deep = clay("#D9820F"), cream = clay("#F8EFDC"), navy = clay("#17233F"), ember = clay("#E4531B"), leaf = clay("#3F7A4A"), dark = clay("#20150D", { roughness: .5 });
  const spots = {};
  // desk
  const desk = grp(room, .82, 0, -.55);
  mesh(box(2.3, .09, .92, .04), cream, -.1, .95, 0, desk);
  for (const [x, z] of [[-1.1, -.32], [.88, -.32], [-1.1, .32], [.88, .32]]) mesh(new T.CapsuleGeometry(.042, .82, 6, 18), deep, x, .47, z, desk);
  // monitor with a live screen
  const mon = grp(desk, .02, .995, -.12), SW = 1.36, SH = .8;
  mesh(box(SW + .11, SH + .11, .085, .05), navy, 0, .64, 0, mon); mesh(box(.12, .22, .07, .03), navy, 0, .16, -.03, mon); mesh(box(.48, .035, .27, .016), navy, 0, .018, 0, mon);
  const sc = document.createElement("canvas"); sc.width = 1360; sc.height = 800; const sx = sc.getContext("2d"), tex = new T.CanvasTexture(sc); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const screen = new T.Mesh(new T.PlaneGeometry(SW, SH), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.set(0, .64, .0445); mon.add(screen);
  mesh(box(.62, .035, .2, .016), navy, -.02, 1.012, .27, desk); for (let i = 0; i < 3; i++) mesh(box(.55, .016, .038, .007), cream, -.02, 1.034, .215 + i * .053, desk);
  mesh(box(.085, .035, .13, .017), ember, .43, 1.012, .27, desk);
  const mug = grp(desk, -.62, .995, .26); mesh(new T.CylinderGeometry(.062, .054, .13, 32), ember, 0, .066, 0, mug); mesh(new T.CylinderGeometry(.051, .051, .01, 28), dark, 0, .128, 0, mug); mesh(new T.TorusGeometry(.036, .012, 12, 26), ember, -.068, .068, 0, mug);
  const pot = grp(desk, .88, .995, -.16); mesh(new T.CylinderGeometry(.085, .064, .15, 32), ember, 0, .075, 0, pot);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, k = i % 3, l = mesh(new T.SphereGeometry(.05, 18, 12), leaf, Math.cos(a) * (.055 + k * .018), .2 + k * .06, Math.sin(a) * (.055 + k * .012), pot); l.scale.set(.52, 1.75, .3); l.rotation.set(Math.sin(a) * .5, -a, -Math.cos(a) * .55); }
  // lamp
  const lamp = grp(desk, -1.1, .995, -.08); mesh(new T.CylinderGeometry(.1, .11, .035, 36), ember, 0, .018, 0, lamp);
  const a1 = mesh(new T.CapsuleGeometry(.0165, .4, 6, 14), ember, -.04, .23, 0, lamp); a1.rotation.z = .2; const a2 = mesh(new T.CapsuleGeometry(.0165, .3, 6, 14), ember, .02, .52, .02, lamp); a2.rotation.z = -.95;
  const shade = grp(lamp, .16, .6, .04); shade.rotation.z = .42; mesh(new T.CylinderGeometry(.045, .125, .16, 36, 1, true), clay("#E4531B", { side: T.DoubleSide }), 0, 0, 0, shade);
  const bulbM = new T.MeshBasicMaterial({ color: "#FFE9B8" }); const bulb = new T.Mesh(new T.SphereGeometry(.05, 20, 14), bulbM); bulb.position.y = -.04; shade.add(bulb);
  const glow = new T.PointLight("#FFB24A", 0, 5, 1.6); glow.position.set(.02, 1.55, -.36); scene.add(glow); const screenGlow = new T.PointLight("#9DB4FF", 0, 3.4, 1.8); screenGlow.position.set(.9, 1.55, .25); scene.add(screenGlow); const fill = new T.PointLight("#FFC98A", 0, 5, 1.4); fill.position.set(1.35, 2.2, 2.1); scene.add(fill);
  // shelf: rocket and graduation cap
  const shelf = grp(room, .84, 2.3, -1.22); mesh(box(1.5, .06, .34, .028), cream, 0, 0, 0, shelf);
  const rk = grp(shelf, -.46, .04, .02); mesh(new T.LatheGeometry(new T.SplineCurve([[.045, .06], [.085, .12], [.092, .24], [.06, .38], [0, .47]].map(p => new T.Vector2(...p))).getPoints(30), 36), cream, 0, 0, 0, rk);
  mesh(new T.SphereGeometry(.033, 20, 14), navy, 0, .27, .078, rk).scale.z = .5; mesh(new T.CylinderGeometry(.05, .04, .05, 28), navy, 0, .05, 0, rk);
  for (let i = 0; i < 3; i++) { const f = grp(rk); f.rotation.y = i * 2.094 + .52; const b = mesh(box(.085, .15, .024, .011), ember, .095, .1, 0, f); b.rotation.z = .38; }
  const cap = grp(shelf, .06, .03, .03); mesh(new T.CylinderGeometry(.1, .115, .1, 36), navy, 0, .055, 0, cap); const bd = mesh(box(.33, .024, .33, .01), navy, 0, .118, 0, cap); bd.rotation.y = .7; mesh(new T.SphereGeometry(.018, 14, 10), gold, 0, .136, 0, cap);
  const ts = mesh(new T.CapsuleGeometry(.007, .14, 4, 8), ember, .17, .075, .075, cap); mesh(new T.SphereGeometry(.022, 12, 10), ember, .17, -.0, .075, cap); ts.castShadow = false;
  [["#E4531B", .2, .045], ["#17233F", .25, .05], ["#F8EFDC", .22, .04], ["#3F7A4A", .24, .052]].reduce((x, [c, h, w]) => { mesh(box(w, h, .18, .01), clay(c), x + w / 2, .03 + h / 2, .01, shelf); return x + w + .006; }, .42);
  // rug
  const rug = mesh(new T.CylinderGeometry(.74, .74, .03, 72), deep, 2.28, .012, .22, scene); rug.castShadow = false; if (transparent) rug.visible = false;

  const fig = makeFigure(); fig.root.position.set(2.28, .03, .22); fig.root.rotation.y = -.2; scene.add(fig.root);
  if (transparent) { room.visible = false; fig.root.position.set(0, 0, 0); fig.root.rotation.y = 0; }
  spots.me = () => fig.root.localToWorld(new T.Vector3(.5, 2.02, .1)); spots.screen = () => screen.localToWorld(new T.Vector3(SW * .42, SH * .4, .03));
  spots.lamp = () => lamp.localToWorld(new T.Vector3(.16, .78, .05)); spots.rocket = () => rk.localToWorld(new T.Vector3(0, .58, 0)); spots.cap = () => cap.localToWorld(new T.Vector3(0, .3, 0));

  // the screen shows examples/mcp_client.py, messages shortened to fit
  const lines = [["$ python examples/mcp_client.py", "#C9B49C"], ['get_shipment({"tracking_id": "TRK2001"})', "#F8EFDC"], ["  REFUSED: not this customer's parcel", "#FF8A66"], ['issue_refund({"amount": 500})', "#F8EFDC"], ["  REFUSED: the eligible refund is 180.00", "#FF8A66"], ['issue_refund({"amount": 180})', "#F8EFDC"], ["  pending_approval: a human decides", "#FFC04D"]];
  const total = lines.reduce((a, l) => a + l[0].length + 14, 0); let drawn = -1;
  const drawScreen = n => {
    n = Math.min(total, n | 0); if (n === drawn) return; drawn = n;
    sx.fillStyle = "#140D08"; sx.fillRect(0, 0, 1360, 800); sx.font = '500 41px "Geist Mono", monospace'; sx.textBaseline = "top"; let k = n, y = 92;
    for (const [t, c] of lines) { if (k <= 0) break; const s = t.slice(0, k); sx.fillStyle = c; sx.fillText(s, 82, y); if (k < t.length) { sx.fillStyle = "#F2A71B"; sx.fillRect(84 + sx.measureText(s).width, y, 21, 42); } k -= t.length + 14; y += 91; }
    tex.needsUpdate = true;
  };
  drawScreen(still ? total : 0);

  const S = { mx: 0, my: 0, tx: 0, ty: 0, p: 0, wave: 0, night: 0, nightT: 0, present: 0, presentT: 0, t0: performance.now(), blink: 2 };
  const size = () => { const w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height; r.setSize(w, h, false); cam.aspect = w / h; };
  const camA = () => { const a = cam.aspect, tan = Math.tan(cam.fov * Math.PI / 360);
    if (transparent) return { p: new T.Vector3(.04, 1.8, 3.75), l: new T.Vector3(.04, 1.7, 0) };
    if (a < 1.05) { const h = 3.15 / a, d = h / 2 / tan; return { p: new T.Vector3(1.36, h * .5 - .24, d), l: new T.Vector3(1.36, h * .5 - .24, 0) }; }
    const d = Math.max(6.35, 3.35 / (tan * a) * .84); const x = 1.5 - .4 * d * tan * a; return { p: new T.Vector3(x, 1.72, d), l: new T.Vector3(x, 1.4, 0) }; };
  const v1 = new T.Vector3(), v2 = new T.Vector3();
  const pose = t => {
    const f = fig, s = Math.sin;
    f.torso.scale.y = 1 + s(t * 1.7) * .006; f.body.rotation.z = s(t * .8) * .008; f.torso.rotation.y = S.mx * .1; f.torso.rotation.z = s(t * .8) * .008;
    f.neck.rotation.y = S.mx * .5 + .1; f.neck.rotation.x = -S.my * .2 + .03; f.neck.rotation.z = -S.mx * .05 + S.wave * .1;
    f.eyes.forEach(e => { e.position.x = S.mx * .013; e.position.y = S.my * .008 - .003; });
    S.blink -= S.dt || 0; if (S.blink < 0) S.blink = 2.2 + Math.random() * 3.2; const b = S.blink < .15 ? s(S.blink / .15 * Math.PI) : 0; f.lids.forEach(l => l.rotation.x = -.62 + b * 1.65 );
    f.brows.forEach(w => w.position.y = (S.wave * .02 + S.present * .008));
    const pr = S.present, w = S.wave; // left hand presents towards the screen, right hand waves
    f.L.sh.rotation.set(lerp(.02, -.5, pr) + s(t * 1.3) * .015, 0, lerp(-.16, -.92, pr)); f.L.el.rotation.set(lerp(-.28, -.35, pr), 0, lerp(.04, -.5, pr)); f.L.ha.rotation.set(lerp(0, -.4, pr), lerp(-1.1, 2.6, pr), 0);
    f.R.sh.rotation.set(lerp(.02, -.25, w) + s(t * 1.3 + 1) * .015, 0, lerp(.16, 2.1, w)); f.R.el.rotation.set(lerp(-.28, 0, w), 0, lerp(-.04, .72 + s(t * 11) * .28, w)); f.R.ha.rotation.set(0, lerp(1.1, Math.PI, w), 0);
  };
  const frame = (t) => {
    pose(t);
    const night = S.night; bg.copy(DAY).lerp(NIGHT, night); wallM.color.copy(DAY).lerp(NIGHT, night * .55); key.intensity = lerp(2.5, .16, night); scene.environmentIntensity = lerp(.5, .07, night); glow.intensity = night * 7; screenGlow.intensity = night * 1.6; fill.intensity = night * 3.4; bulbM.color.set(night > .5 ? "#FFE2A0" : "#FFF6E0");
    const A = camA(); let pos = A.p, look = A.l;
    pos.x += S.mx * .16 * (1 - S.p); pos.y += S.my * .07 * (1 - S.p);
    if (S.p > 0) { const e = ease(S.p), tan = Math.tan(cam.fov * Math.PI / 360), d = Math.min(SH / 2 / tan, SW / 2 / (tan * cam.aspect)) * .93; screen.getWorldPosition(v1); v2.copy(v1); v2.z += d; const u = Math.pow(e, 1.15);
      pos = pos.clone().lerp(v2, u); look = look.clone().lerp(v1, Math.min(1, e * 1.25)); }
    cam.position.copy(pos); cam.lookAt(look); cam.updateProjectionMatrix(); r.render(scene, cam);
    if (onSpots) { const o = {}; for (const k in spots) { v1.copy(spots[k]()).project(cam); o[k] = [(v1.x + 1) / 2, (1 - v1.y) / 2]; } onSpots(o); }
  };
  // run only while visible; drop resolution if the device struggles
  let resize = false, on = false, raf = 0, last = 0, slow = 0, n = 0;
  const loop = now => {
    if (!on) return; raf = requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; S.dt = dt; const k = 1 - Math.pow(.002, dt);
    S.mx += (S.tx - S.mx) * k; S.my += (S.ty - S.my) * k; S.night += (S.nightT - S.night) * k; S.present += (S.presentT - S.present) * (1 - Math.pow(.02, dt)); S.wave += ((now < S.waveEnd ? 1 : 0) - S.wave) * (1 - Math.pow(.004, dt));
    if (resize) { resize = false; r.setPixelRatio(dpr); size(); } // resizing clears the canvas, so do it right before drawing
    const t = (now - S.t0) / 1000; drawScreen((t - (S.delay || 0)) * 26); frame(t);
    n++; if (n > 20) { slow = slow * .95 + dt * .05; if (slow > .034 && dpr > .8 && n % 45 === 0) { dpr = Math.max(.8, dpr * .8); resize = true; } }
  };
  const ray = new T.Raycaster(), hits = { me: fig.root, screen: mon, lamp, rocket: rk, cap };
  size();
  return {
    S, frame, size, r, scene, cam, fig, drawScreen, total,
    start() { if (!on) { on = true; last = performance.now(); raf = requestAnimationFrame(loop); } }, stop() { on = false; cancelAnimationFrame(raf); },
    wave() { S.waveEnd = performance.now() + 2200; }, replay() { S.t0 = performance.now(); S.delay = 0; },
    pick(x, y) { ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), cam); let best = null, bd = 1e9; for (const k in hits) { const h = ray.intersectObject(hits[k], true)[0]; if (h && h.distance < bd) { bd = h.distance; best = k; } } return best; },
  };
}
