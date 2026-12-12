import * as THREE from "three";

export type PetalEngine = {
  frame: (o: { ribbon?: { p: number; color: string }; sm: number; vel: number; ring: number; roseScale: number; roseOpacity: number; roseSpin: number; palette: string[]; t: number }) => void;
  storm: (strength: number, palette: string[], dir?: 1 | -1) => void;
  resize: () => void;
  resizeTo?: (w: number, h: number) => void;
  dispose: () => void;
};

const STORM_N = 320;
const RING_N = 150;

function petalGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -1);
  s.bezierCurveTo(0.95, -0.7, 0.95, 0.65, 0, 1);
  s.bezierCurveTo(-0.95, 0.65, -0.95, -0.7, 0, -1);
  return new THREE.ShapeGeometry(s, 10);
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function createPetals(canvas: HTMLCanvasElement): PetalEngine {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
  cam.position.z = 10;
  const geo = petalGeo();
  const mat = () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthTest: false, vertexColors: false });

  // ---- storm petals
  const storm = new THREE.InstancedMesh(geo, mat(), STORM_N);
  storm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(STORM_N * 3), 3);
  storm.frustumCulled = false;
  storm.renderOrder = 5;
  scene.add(storm);
  const P = Array.from({ length: STORM_N }, () => ({ x: 0, y: 0, vx: 0, vy: 0, size: 0, rot: 0, vr: 0, flip: 0, vf: 0, life: 0, max: 1, col: new THREE.Color("#b3162a") }));
  // ---- ring petals (intro)
  const ring = new THREE.InstancedMesh(geo, mat(), RING_N);
  ring.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(RING_N * 3), 3);
  ring.frustumCulled = false;
  ring.renderOrder = 4;
  scene.add(ring);
  const R = Array.from({ length: RING_N }, (_, i) => ({
    a: (i / RING_N) * Math.PI * 2 + rnd(-0.05, 0.05), rad: rnd(0.78, 1.18), size: rnd(6, 15), sp: rnd(0.6, 1.4), ph: rnd(0, 6.28), fx: rnd(-1, 1), fy: rnd(-1, 1),
    col: new THREE.Color(["#b3162a", "#c8182f", "#8e0f20", "#d63a4c"][i % 4]),
  }));
  R.forEach((r, i) => ring.setColorAt(i, r.col));

  // ---- rose (intro dive)
  const rose = new THREE.Group();
  rose.renderOrder = 3;
  scene.add(rose);
  const rings = [
    { n: 7, r: 0.78, w: 0.62, h: 0.78, c: "#a8122a", z: 0 },
    { n: 6, r: 0.6, w: 0.52, h: 0.66, c: "#b81630", z: 1 },
    { n: 6, r: 0.44, w: 0.42, h: 0.52, c: "#9a0f25", z: 2 },
    { n: 5, r: 0.3, w: 0.34, h: 0.4, c: "#c01a35", z: 3 },
    { n: 5, r: 0.18, w: 0.24, h: 0.28, c: "#7d0a1c", z: 4 },
    { n: 4, r: 0.08, w: 0.16, h: 0.18, c: "#55050f", z: 5 },
  ];
  const roseMats: THREE.MeshBasicMaterial[] = [];
  rings.forEach((g, gi) => {
    for (let i = 0; i < g.n; i++) {
      const m = new THREE.MeshBasicMaterial({ color: g.c, side: THREE.DoubleSide, transparent: true, depthTest: false });
      roseMats.push(m);
      const p = new THREE.Mesh(geo, m);
      const a = (i / g.n) * Math.PI * 2 + gi * 0.55;
      p.position.set(Math.cos(a) * g.r * 0.5, Math.sin(a) * g.r * 0.5, g.z * 0.1);
      p.rotation.z = a - Math.PI / 2;
      p.scale.set(g.w * 0.5, g.h * 0.5, 1);
      p.renderOrder = 3 + g.z;
      // lighter rim
      const m2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(g.c).offsetHSL(0, 0, 0.07), side: THREE.DoubleSide, transparent: true, depthTest: false });
      roseMats.push(m2);
      const rim = new THREE.Mesh(geo, m2);
      rim.position.set(0, 0.06, -0.01);
      rim.scale.set(1.0, 1.04, 1);
      rim.renderOrder = 3 + g.z;
      p.add(rim);
      rose.add(p);
    }
  });
  const centre = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), new THREE.MeshBasicMaterial({ color: "#2a0207", transparent: true, depthTest: false }));
  centre.position.z = 1;
  centre.renderOrder = 12;
  roseMats.push(centre.material as THREE.MeshBasicMaterial);
  rose.add(centre);

  // ---- silk ribbon (sweeps around the bouquet between scenes)
  const RN = 90;
  const ribGeo = new THREE.BufferGeometry();
  const ribPos = new Float32Array((RN + 1) * 2 * 3);
  const ribIdx: number[] = [];
  for (let i = 0; i < RN; i++) { const a = i * 2; ribIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  ribGeo.setAttribute("position", new THREE.BufferAttribute(ribPos, 3));
  ribGeo.setIndex(ribIdx);
  const ribMat = new THREE.MeshBasicMaterial({ color: "#9b1b30", side: THREE.DoubleSide, transparent: true, depthTest: false });
  const ribbonMesh = new THREE.Mesh(ribGeo, ribMat);
  ribbonMesh.frustumCulled = false;
  ribbonMesh.renderOrder = 6;
  ribbonMesh.visible = false;
  scene.add(ribbonMesh);
  const ribPoint = (s: number, W: number, H: number, ph: number) => {
    const th = s * Math.PI * 3.1 + ph;
    const rad = Math.min(W, H) * 0.42 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, s))), 0.55);
    const cx = (s - 0.5) * W * 1.25;
    return [cx + Math.cos(th) * rad * 1.15, Math.sin(th) * rad * 0.78 + Math.sin(s * 9) * H * 0.03];
  };

  const dummy = new THREE.Object3D();
  let W = 1, H = 1, spawnIdx = 0;
  const resize = () => {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    cam.left = -W / 2; cam.right = W / 2; cam.top = H / 2; cam.bottom = -H / 2; cam.updateProjectionMatrix();
  };
  resize();
  const resizeTo = (w: number, h: number) => {
    W = Math.max(1, w); H = Math.max(1, h);
    renderer.setSize(W, H, false);
    cam.left = -W / 2; cam.right = W / 2; cam.top = H / 2; cam.bottom = -H / 2; cam.updateProjectionMatrix();
  };

  const stormFn = (strength: number, palette: string[], dir: 1 | -1 = 1) => {
    const n = Math.floor(46 * strength);
    for (let i = 0; i < n; i++) {
      const p = P[spawnIdx++ % STORM_N]!;
      const fromLeft = dir === 1;
      p.x = (fromLeft ? -W * 0.55 : W * 0.55) + rnd(-80, 80);
      p.y = rnd(-H * 0.5, H * 0.5);
      p.vx = dir * rnd(380, 1500) * (0.6 + strength * 0.5);
      p.vy = rnd(-260, 420);
      p.size = rnd(8, 26) * (W < 700 ? 0.7 : 1);
      p.rot = rnd(0, 6.28); p.vr = rnd(-5, 5);
      p.flip = rnd(0, 6.28); p.vf = rnd(4, 11);
      p.life = 0; p.max = rnd(1.4, 2.8);
      p.col.set(palette[Math.floor(Math.random() * palette.length)]!).offsetHSL(rnd(-0.015, 0.015), 0, rnd(-0.06, 0.06));
      storm.setColorAt(spawnIdx % STORM_N === 0 ? STORM_N - 1 : (spawnIdx - 1) % STORM_N, p.col);
    }
    if (storm.instanceColor) storm.instanceColor.needsUpdate = true;
  };

  let last = performance.now();
  const frame: PetalEngine["frame"] = ({ ribbon, sm, vel, ring: ringAmt, roseScale, roseOpacity, roseSpin, palette, t }) => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // ambient drizzle driven by scroll velocity
    if (Math.abs(vel) > 0.02 && Math.random() < Math.min(0.5, Math.abs(vel) * 3)) stormFn(0.12, palette, vel > 0 ? 1 : -1);

    // storm petals
    for (let i = 0; i < STORM_N; i++) {
      const p = P[i]!;
      if (p.life >= p.max) { dummy.position.set(0, 0, -9999); dummy.scale.set(0, 0, 0); dummy.updateMatrix(); storm.setMatrixAt(i, dummy.matrix); continue; }
      p.life += dt;
      p.vy += Math.sin(p.life * 3 + i) * 260 * dt;
      p.vx *= 1 - 0.35 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.flip += p.vf * dt;
      const fade = Math.min(1, (p.max - p.life) * 2);
      const f = 0.25 + 0.75 * Math.abs(Math.cos(p.flip));
      dummy.position.set(p.x, p.y, 2);
      dummy.rotation.set(0, 0, p.rot);
      dummy.scale.set(p.size * 0.55 * f * fade, p.size * fade, 1);
      dummy.updateMatrix();
      storm.setMatrixAt(i, dummy.matrix);
    }
    storm.instanceMatrix.needsUpdate = true;

    // ring petals
    const k = Math.min(W, H);
    for (let i = 0; i < RING_N; i++) {
      const r = R[i]!;
      const ang = r.a + t * 0.12 * r.sp;
      const rr = k * 0.36 * r.rad * (1 - 0.82 * Math.max(0, ringAmt - 1)); // ringAmt 0..1 forming, 1..2 collapsing
      const form = Math.min(1, ringAmt);
      const sx = Math.cos(r.ph) * W * 0.7, sy = Math.sin(r.ph) * H * 0.7;
      const x = THREE.MathUtils.lerp(sx * (1 + r.fx), Math.cos(ang) * rr, form * form * (3 - 2 * form));
      const y = THREE.MathUtils.lerp(sy * (1 + r.fy), Math.sin(ang) * rr, form * form * (3 - 2 * form));
      const vis = ringAmt <= 0 ? 0 : 1 - Math.min(1, Math.max(0, ringAmt - 1.45) / 0.5);
      const fl = 0.3 + 0.7 * Math.abs(Math.cos(t * r.sp * 1.4 + r.ph));
      dummy.position.set(x, y, 1);
      dummy.rotation.set(0, 0, ang + t * 0.8 * r.sp + r.ph);
      dummy.scale.set(r.size * 0.6 * fl * Math.max(0, vis), r.size * Math.max(0, vis), 1);
      dummy.updateMatrix();
      ring.setMatrixAt(i, dummy.matrix);
    }
    ring.instanceMatrix.needsUpdate = true;

    // rose
    rose.visible = roseOpacity > 0.001;
    const rs = k * 0.26 * roseScale;
    rose.scale.set(rs, rs, 1);
    rose.rotation.z = roseSpin;
    roseMats.forEach((m) => (m.opacity = roseOpacity));
    // ribbon
    const rp = ribbon?.p ?? -1;
    ribbonMesh.visible = rp > 0 && rp < 1;
    if (ribbonMesh.visible && ribbon) {
      ribMat.color.set(ribbon.color);
      const head = rp * 1.45, tailS = head - 0.5;
      const w0 = Math.min(W, H) * 0.045;
      let px = 0, py = 0;
      for (let i = 0; i <= RN; i++) {
        const s = Math.min(1, Math.max(0, tailS + (head - tailS) * (i / RN)));
        const [x, y] = ribPoint(s, W, H, 0.6) as [number, number];
        const [x2, y2] = ribPoint(Math.min(1, s + 0.004), W, H, 0.6) as [number, number];
        let dx = x2 - x, dy = y2 - y;
        const l = Math.hypot(dx, dy) || 1;
        dx /= l; dy /= l;
        const flutter = 0.3 + 0.7 * Math.abs(Math.cos(s * 16 + t * 2.2));
        const edge = Math.sin(Math.PI * (i / RN)); // taper at both ends
        const hw = w0 * flutter * (0.15 + 0.85 * edge);
        px = -dy * hw; py = dx * hw;
        ribPos.set([x + px, y + py, 3, x - px, y - py, 3], i * 6);
      }
      ribGeo.getAttribute("position").needsUpdate = true;
    }
    renderer.render(scene, cam);
  };

  return {
    frame,
    storm: stormFn,
    resize,
    resizeTo,
    dispose: () => {
      renderer.dispose();
      geo.dispose();
    },
  };
}
