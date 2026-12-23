// 3D-Bausteine: Holz, Glas, Murmeln (aus Marble Attaq), Bahn und Röhren.
import * as T from './three.module.min.js';
import { track, at, R, CAP } from './core.js';
export { T };

export const BALL = .41;
export const COLORS = [0, '#d8203a', '#ffae00', '#1759d6', '#17a058', '#9238cf', '#f4f1ea', '#0fb5c4'];
export const NAMES = ['', 'Rot', 'Gelb', 'Blau', 'Grün', 'Violett', 'Weiß', 'Türkis'];
export const WORLDS = ['#f0a98c', '#8ec7d2', '#b9cf7a', '#f4c75b', '#ea7b68', '#8a5a86', '#2f7f86', '#4c5da3', '#2b2f5e', '#14424a'];

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

function woodTex(base, dark, light) {
  const t = tex(canvas(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const y = rnd() * h, a = 3 + rnd() * 9, f = .006 + rnd() * .008, p = rnd() * 6;
      g.strokeStyle = rnd() < .6 ? dark : light; g.globalAlpha = .08 + rnd() * .22; g.lineWidth = .6 + rnd() * 3.2;
      g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * f + p) * a); g.stroke();
    }
  }));
  t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}

function envMap(renderer) {
  const s = new T.Scene(); s.background = new T.Color('#8d8177');
  const box = (x, y, z, w, h, i, c = '#ffffff') => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(-5, 8, 3, 5, 5, 9); box(7, 5, -4, 3, 7, 4, '#ffe2b8'); box(0, 4, 10, 9, 2, 2.5, '#dff1ff'); box(0, -8, 0, 20, 20, .5, '#a5673f');
  const p = new T.PMREMGenerator(renderer), e = p.fromScene(s, .03).texture; p.dispose(); return e;
}

export function makeKit(renderer) {
  const env = envMap(renderer);
  const birch = woodTex('#edd3ab', '#b98a55', '#fff0d2'), cherry = woodTex('#b8683d', '#6e3216', '#dd9565'), walnut = woodTex('#5b3422', '#2c150b', '#855138');
  const std = (o) => new T.MeshStandardMaterial({ roughness: .55, ...o });
  const mat = {
    birch: std({ map: birch }), cherry: std({ map: cherry }), walnut: std({ map: walnut, roughness: .5 }),
    rust: std({ color: '#8b4a2b', roughness: .85, metalness: .35, map: birch }),
    brass: std({ color: '#d9a441', roughness: .3, metalness: .6 }),
    dark: std({ color: '#3a1f12', roughness: .8 }), steel: std({ color: '#cfd3d6', roughness: .25, metalness: .9 }),
    ice: new T.MeshPhysicalMaterial({ color: '#cdefff', roughness: .12, transparent: true, opacity: .55, flatShading: true, clearcoat: 1 })
  };
  const swirl = (a, b, c) => tex(canvas(256, 128, (g, w, h) => {
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      g.strokeStyle = i % 2 ? b : c; g.globalAlpha = .55; g.lineWidth = 4 + (i % 3) * 5; g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, (i + .5) * h / 7 + Math.sin(x / w * Math.PI * 2 + i) * 13); g.stroke();
    }
  }));
  const glass = map => new T.MeshPhysicalMaterial({ map, roughness: .16, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.1 });
  const ballMat = COLORS.map((c, i) => {
    if (!i) return null; const k = new T.Color(c), l = k.clone().lerp(new T.Color('#fff'), .28), d = k.clone().lerp(new T.Color(i === 6 ? '#9db4c8' : '#000'), .3);
    return glass(swirl(c, '#' + l.getHexString(), '#' + d.getHexString()));
  });
  ballMat[9] = glass(tex(canvas(256, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, h); ['#d8203a', '#ffb400', '#17a058', '#0fb5c4', '#1759d6', '#9238cf', '#d8203a'].forEach((c, i) => l.addColorStop(i / 6, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); })));
  const grey = new T.MeshPhysicalMaterial({ color: '#8b8580', roughness: .5, clearcoat: .4 });
  const sym = ['', 'kreis', 'dreieck', 'quadrat', 'stern', 'raute', 'kreuz', 'ring', '', 'plus', 'frage'].map((n, i) => n && new T.SpriteMaterial({
    depthTest: true, map: tex(canvas(96, 96, g => {
      g.translate(48, 48); g.fillStyle = i === 6 ? '#26313d' : '#fff'; g.strokeStyle = g.fillStyle; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath();
      const poly = (k, r1, r2 = r1, o = 0) => { for (let j = 0; j < k; j++) { const a = j / k * 6.2832 - 1.5708 + o, r = j % 2 ? r2 : r1; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); };
      if (n === 'kreis') { g.arc(0, 0, 19, 0, 7); g.fill(); } if (n === 'dreieck') poly(3, 27); if (n === 'quadrat') poly(4, 27, 27, .785); if (n === 'stern') poly(10, 29, 13); if (n === 'raute') poly(4, 28, 19);
      if (n === 'kreuz') { g.moveTo(-16, -16); g.lineTo(16, 16); g.moveTo(16, -16); g.lineTo(-16, 16); g.stroke(); } if (n === 'ring') { g.arc(0, 0, 17, 0, 7); g.stroke(); }
      if (n === 'plus') { g.moveTo(-20, 0); g.lineTo(20, 0); g.moveTo(0, -20); g.lineTo(0, 20); g.stroke(); }
      if (n === 'frage') { g.font = '800 68px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 4); }
    }))
  }));
  const sph = new T.SphereGeometry(BALL, 32, 20), iceG = new T.IcosahedronGeometry(BALL * 1.27, 1);
  const up = new T.Vector3(0, .85, .55).normalize().multiplyScalar(BALL * 1.06);

  // Murmel = Gruppe (steht) + Kugel (rollt) + Symbol + Eis
  function marble(v, symbols) {
    const g = new T.Group(), f = v & 15, m = new T.Mesh(sph, ballMat[f]);
    m.castShadow = true; m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
    const s = new T.Sprite(sym[f]); s.position.copy(up); s.scale.setScalar(.5);
    g.add(m, s); g.userData = { f, m, s, hidden: false, ice: null };
    if (v & 16) { const i = new T.Mesh(iceG, mat.ice); i.rotation.set(1, 2, 3); g.add(i); g.userData.ice = i; }
    look(g, symbols); return g;
  }
  function look(g, symbols) {
    const u = g.userData; u.m.material = u.hidden ? grey : ballMat[u.f];
    u.s.material = sym[u.hidden ? 10 : u.f]; u.s.visible = u.hidden || symbols;
  }
  function flat(geo, scale, ox) { // Holzmaserung von oben auflegen
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / scale + ox, (p.getZ(i) + p.getY(i) * .7) / scale + ox * 1.7);
    return geo;
  }

  const H = .45, TY = .46, CY = H + TY, MY = CY + .08; // H: die Bahn liegt höher als die Röhrenenden; CY, MY: Murmelmitte auf der Bahn und an der Mündung
  const mouthV = R + .62, slotV = j => mouthV + .52 + (CAP - 1 - j) * .9, endV = slotV(0) + .56;
  const rr = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const slab = (shape, h, m, ox, scale = 6) => { const g = new T.ExtrudeGeometry(shape, { depth: h, bevelSize: .07, bevelThickness: .07, bevelSegments: 3, curveSegments: 20 }); g.rotateX(-Math.PI / 2); const q = new T.Mesh(flat(g, scale, ox), m); q.castShadow = q.receiveShadow = true; return q; };

  // Rinne: Querschnitt entlang der Bahn gezogen; vor den Röhren ist der Außenrand offen
  function groove(tr) {
    const P = [[-.6, -H - .02], [-.58, .36], [-.52, .41], [-.45, .38], [-.36, .2], [-.2, .08], [0, .04], [.2, .08], [.36, .2], [.45, .38], [.52, .41], [.58, .36], [.6, -H - .02]];
    const N = Math.round(tr.len / .07), pos = [], uv = [], ix = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N * tr.len; let gap = 0;
      for (const m of tr.mouth) { let d = Math.abs(s - m); d = Math.min(d, tr.len - d); gap = Math.max(gap, 1 - Math.min(1, Math.max(0, (d - .42) / .16))); }
      P.forEach(([o, y], k) => { const [u, v] = at(tr, s, o); pos.push(u, o > .1 ? Math.min(y, y + (.07 - y) * gap) + H : y + H, v); uv.push(s / 5, k / 12 * .4); });
    }
    const K = P.length; for (let i = 0; i < N; i++) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = a + K; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const cher = mat.cherry.clone(); cher.side = T.DoubleSide; const m = new T.Mesh(g, cher); m.castShadow = m.receiveShadow = true; return m;
  }
  const tubeMat = new T.MeshPhysicalMaterial({ color: '#eefaff', roughness: .05, transparent: true, opacity: .07, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false });
  // Ganzes Spielbrett zu einem Level. Lokale Achsen: x = entlang der Geraden, z = quer dazu
  function table(n, cups) {
    const tr = track(n), g = new T.Group(), hu = tr.L + R + 1.05, hv = endV + .5;
    const plate = slab(rr(hu * 2, hv * 2, .9), .5, mat.birch, .3); plate.position.y = -.57; g.add(plate);
    const rim = slab(rr(hu * 2 + .5, hv * 2 + .5, 1.1), .3, mat.walnut, .6); rim.position.y = -.72; g.add(rim);
    g.add(groove(tr));
    // Mittelinsel mit einer Mulde je Farbreihe
    const isle = slab(rr(tr.L * 2 + 1.36, 1.36, .67), .16 + H, mat.walnut, .1); g.add(isle);
    g.userData.bowl = (k, all) => [(k - (all - 1) / 2) * Math.min(1.05, (tr.L * 2 + .3) / Math.max(1, all - 1)), .23 + H + BALL * .8];
    // Röhre: dreht sich um ihre Mündung. Gruppe p steht, Gruppe q kippt; in q zählt z von der Mündung nach außen
    const tubes = tr.u.map((u, i) => {
      const p = new T.Group(), q = new T.Group(), sd = tr.side[i], len = endV - mouthV, mid = len / 2; p.position.set(u, 0, sd * mouthV); if (sd < 0) p.rotation.y = Math.PI; q.position.y = MY; p.add(q);
      const add = (geo, m, x, y, z, to = q) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
      add(new T.BoxGeometry(1.02, .09, len), mat.dark, 0, -.5, mid);
      for (const s of [-1, 1]) add(new T.BoxGeometry(.07, .26, len), mat.cherry, s * .52, -.42, mid);
      const gl = add(new T.CylinderGeometry(.49, .49, len, 28, 1, true), tubeMat, 0, 0, mid); gl.rotation.x = Math.PI / 2; gl.castShadow = gl.receiveShadow = false; gl.renderOrder = 3;
      add(new T.CylinderGeometry(.55, .55, .3, 28), mat.walnut, 0, 0, len + .08).rotation.x = Math.PI / 2;
      add(new T.TorusGeometry(.5, .055, 10, 32), mat.brass, 0, 0, 0);
      add(new T.BoxGeometry(1.24, H + .02, .3), mat.walnut, 0, H / 2 - .01, .2, p); // Auflager
      // Riegel hält die Murmeln zurück, die nicht dran sind
      const gate = new T.Group(); add(new T.CylinderGeometry(.06, .06, 1.1, 12), mat.brass, 0, .1, 0, gate); add(new T.SphereGeometry(.13, 16, 12), mat.brass, 0, .68, 0, gate); gate.visible = false; q.add(gate);
      // Verschluss fertiger Röhren
      const ck = new T.Group(); add(new T.CylinderGeometry(.58, .58, .34, 32), mat.walnut, 0, 0, .04, ck).rotation.x = Math.PI / 2; for (let j = 0; j < CAP - 1; j++) add(new T.TorusGeometry(.51, .05, 8, 36), mat.brass, 0, 0, slotV(j) - mouthV - .45, ck); ck.visible = false; q.add(ck);
      const glow = new T.Mesh(new T.PlaneGeometry(1.7, len + .8), new T.MeshBasicMaterial({ color: '#12cfff', transparent: true, opacity: 0, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(0, .015, mid + .1); p.add(glow);
      g.add(p); p.userData = { q, ck, gate, glow, ang: 0, seal: 0 }; return p;
    });
    const ringG = new T.TorusGeometry(.33, .06, 10, 28), rings = Array.from({ length: cups }, () => { const q = new T.Mesh(ringG, mat.brass); q.rotation.x = Math.PI / 2; q.position.y = .2 + H; q.castShadow = true; g.add(q); return q; });
    // Pfeile in der Rinne zeigen die Rollrichtung
    const chev = new T.Shape(); [[-.16, .2], [.02, .2], [.2, 0], [.02, -.2], [-.16, -.2], [.02, 0]].forEach(([x, y], i) => i ? chev.lineTo(x, y) : chev.moveTo(x, y));
    const cg = new T.ShapeGeometry(chev), cm = new T.MeshBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: .8 }), num = 10;
    for (let i = 0; i < num; i++) { const s = (i + .5) / num * tr.len, [x, z] = at(tr, s), [x2, z2] = at(tr, s + .05), q = new T.Group(), c = new T.Mesh(cg, cm); c.rotation.x = -Math.PI / 2; q.add(c); q.position.set(x, .115 + H, z); q.rotation.y = Math.atan2(-(z2 - z), x2 - x); g.add(q); }
    const dimG = new T.CircleGeometry(.33, 28), dim = (x) => { const d = new T.Mesh(dimG, mat.dark); d.rotation.x = -Math.PI / 2; d.position.set(x, .236 + H, 0); d.receiveShadow = true; g.add(d); };
    Object.assign(g.userData, { tr, hu: hu + .25, hv: hv + .25, tubes, rings, dim }); return g;
  }
  return { env, mat, marble, look, table, CY, MY, mouthV, endV, slot: j => slotV(j) - mouthV };
}
