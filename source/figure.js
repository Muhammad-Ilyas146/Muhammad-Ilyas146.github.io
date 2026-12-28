// A small clay version of Muhammad Ilyas. Head, hair, beard, jacket and hands are sculpted
// meshes (figure.bin); the rest is built from simple rounded shapes.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import bytes from "./figure.bin"; import meta from "./figure.json";

export const clay = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: .66, clearcoat: .12, clearcoatRoughness: .5, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (p) p.add(o); return o; };
export const box = (w, h, d, r = .04) => new RoundedBoxGeometry(w, h, d, 5, r);
export const grp = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
const raw = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const part = n => {
  const [a, nv, b, ni, s, c] = meta[n], q = new Int16Array(raw, a, nv * 3), f = new Float32Array(nv * 3); for (let i = 0; i < f.length; i++) f[i] = q[i] / 32767 * s;
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(f, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(raw, b, ni), 1)); g.setAttribute("normal", new T.BufferAttribute(new Int8Array(raw, c, nv * 4).filter((_, i) => i % 4 < 3), 3, true)); return g;
};

export function makeFigure() {
  const skin = clay("#D08F62", { side: T.DoubleSide }), hair = clay("#1D110B", { roughness: .5, clearcoat: .3 }), jacket = clay("#17233F", { side: T.DoubleSide }), tee = clay("#F1E6D2"),
    trousers = clay("#3A2A20"), shoe = clay("#F6EEDC"), sole = clay("#E4531B"), white = clay("#FFFBF2", { roughness: .3, clearcoat: .8 }), iris = clay("#2B150B", { roughness: .15, clearcoat: 1 }), lip = clay("#A84E3A");
  const root = new T.Group(), body = grp(root);
  for (const s of [-1, 1]) {
    const leg = grp(body, s * .142, .86, 0); leg.rotation.z = s * .04;
    mesh(new T.CapsuleGeometry(.128, .56, 10, 28), trousers, 0, -.35, 0, leg);
    mesh(new T.TorusGeometry(.118, .026, 14, 36), trousers, 0, -.69, 0, leg).rotation.x = Math.PI / 2;
    mesh(box(.215, .14, .4, .066), shoe, 0, -.775, .075, leg).rotation.y = s * .16;
    mesh(box(.228, .055, .418, .026), sole, 0, -.835, .075, leg).rotation.y = s * .16;
  }
  mesh(new T.SphereGeometry(.26, 36, 24), trousers, 0, .87, 0, body).scale.set(1, .62, .74);

  const torso = grp(body, 0, .92, 0);
  mesh(part("jacket"), jacket, 0, 0, 0, torso); mesh(part("tee"), tee, 0, 0, 0, torso);
  mesh(new T.CylinderGeometry(.088, .1, .24, 28), skin, 0, .74, .005, torso);

  const handG = part("hand");
  const arm = s => {
    const sh = grp(torso, s * .292, .545, 0); mesh(new T.SphereGeometry(.096, 28, 20), jacket, 0, 0, 0, sh);
    mesh(new T.CapsuleGeometry(.094, .25, 8, 26), jacket, 0, -.16, 0, sh);
    const el = grp(sh, 0, -.32, 0); mesh(new T.CapsuleGeometry(.086, .16, 8, 26), jacket, 0, -.09, 0, el);
    mesh(new T.TorusGeometry(.067, .024, 14, 32), jacket, 0, -.195, 0, el).rotation.x = Math.PI / 2;
    mesh(new T.CylinderGeometry(.045, .055, .14, 22), skin, 0, -.24, 0, el);
    const ha = grp(el, 0, -.335, 0), h = mesh(handG, skin, 0, 0, 0, ha); h.scale.set(s * 1.12, 1.12, 1.12);
    return { sh, el, ha };
  };
  const L = arm(-1), R = arm(1);

  const neck = grp(torso, 0, .78, 0), head = grp(neck, 0, .345, .025); head.scale.setScalar(1.14);
  mesh(part("skin"), skin, 0, 0, 0, head); mesh(part("beard"), hair, 0, 0, 0, head); mesh(part("hair"), hair, 0, 0, 0, head);
  const smile = new T.CatmullRomCurve3([[-.082, -.128, .243], [-.048, -.152, .277], [0, -.163, .291], [.048, -.152, .277], [.082, -.128, .243]].map(p => new T.Vector3(...p)));
  mesh(new T.TubeGeometry(smile, 30, .0085, 10), lip, 0, -.004, .001, head);
  const eyes = [], lids = [], brows = [];
  for (const s of [-1, 1]) {
    const e = grp(head, s * .11, .052, .252); e.rotation.y = s * .2;
    const w = mesh(new T.SphereGeometry(.051, 30, 22), white, 0, 0, 0, e); w.scale.set(1.08, .82, .62); w.castShadow = false;
    const pu = grp(e, 0, 0, .0215), ir = mesh(new T.SphereGeometry(.0315, 24, 18), iris, 0, 0, 0, pu); ir.scale.z = .42; ir.castShadow = false;
    const gl = new T.Mesh(new T.SphereGeometry(.0075, 10, 8), new T.MeshBasicMaterial({ color: "#fff" })); gl.position.set(-.009, .011, .0105); pu.add(gl); eyes.push(pu);
    const lid = mesh(new T.SphereGeometry(.0545, 30, 16, 0, Math.PI * 2, 0, Math.PI * .5), skin, 0, 0, 0, e); lid.scale.set(1.1, .92, .68); lid.rotation.x = -.55; lid.castShadow = false; lids.push(lid);
    const c = new T.CatmullRomCurve3([[.052, .148, .286], [.09, .158, .28], [.135, .155, .256], [.176, .13, .218]].map(p => new T.Vector3(p[0] * s, p[1], p[2])));
    const g = new T.TubeGeometry(c, 24, .0185, 12), pos = g.attributes.position; // taper towards the temple
    for (let i = 0; i <= 24; i++) { const u = i / 24, k = Math.sin(Math.PI * Math.min(1, .16 + u * .84)) * .55 + .5, q = c.getPointAt(u); for (let j = 0; j <= 12; j++) { const n = i * 13 + j; pos.setXYZ(n, q.x + (pos.getX(n) - q.x) * k, q.y + (pos.getY(n) - q.y) * k, q.z + (pos.getZ(n) - q.z) * k); } }
    g.computeVertexNormals(); const b = grp(head); mesh(g, hair, 0, 0, 0, b); brows.push(b);
  }
  return { root, body, torso, neck, head, L, R, eyes, lids, brows };
}
