import * as T from "three";
import { fleet } from "./sim";
export const mat = (color, metalness = 0, roughness = 0.7) =>
  new T.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    side: T.DoubleSide,
  });
export const basic = (color) =>
  new T.MeshBasicMaterial({ color, side: T.DoubleSide });
export const cube = new T.BoxGeometry();
export function mesh(root, geo, m, x = 0, y = 0, z = 0) {
  let a = new T.Mesh(geo, m);
  a.position.set(x, y, z);
  root.add(a);
  return a;
}
export function box(root, m, x, y, z, w, h, d) {
  let a = mesh(root, cube, m, x, y, z);
  a.scale.set(w, h, d);
  return a;
}
export function texture(w, h, draw) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
const rubber = mat(0x111216),
  dark = mat(0x131820, 0.43, 0.28),
  rim = mat(0xbac1ca, 0.84, 0.21),
  glass = mat(0x152439, 0.54, 0.075);
const shadow = new T.MeshBasicMaterial({
  map: texture(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, "#000e");
    g.addColorStop(0.65, "#0009");
    g.addColorStop(1, "#0000");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }),
  transparent: true,
  depthWrite: false,
});
export function shade(root, x, y, z, w, d) {
  let a = mesh(root, new T.PlaneGeometry(w, d), shadow, x, y, z);
  a.rotation.x = -Math.PI / 2;
  return a;
}
export function vehicle(id, color) {
  let root = new T.Group(),
    body = new T.Group(),
    paint = mat(color, 0.56, 0.21),
    tail = basic(0xff1732),
    front = basic(0xfff8de),
    back = basic(0x242529);
  root.add(body);
  let [, , , , , , width, length, H] = fleet[id],
    W = width / 2,
    L = length / 2,
    B = 0.81 + (H - 1.2) * 0.58;
  shade(root, 0, 0.047, 0, 3.6, 7);
  function shell(rows, m) {
    let v = [],
      idx = [];
    for (let [z, w, y, h] of rows) {
      let k = v.length / 3;
      for (let [a, b] of [
        [-1, 0],
        [-0.998, 0.55],
        [-0.94, 0.84],
        [-0.81, 0.96],
        [-0.51, 1],
        [0, 1.014],
        [0.51, 1],
        [0.81, 0.96],
        [0.94, 0.84],
        [0.998, 0.55],
        [1, 0],
      ])
        v.push(a * w, y + b * (h - y), z);
      if (k)
        for (let j = 0; j < 11; j++) {
          let a = k + j,
            b = k + ((j + 1) % 11);
          idx.push(a - 11, a, b, b, b - 11, a - 11);
        }
    }
    let k = v.length / 3 - 11;
    for (let i = 1; i < 10; i++) idx.push(0, i, i + 1, k, k + i + 1, k + i);
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    mesh(body, g, m);
  }
  let long = id === 3 || id === 4;
  shell(
    [
      [-L, 0.81 * W, 0.19, long ? B * 0.92 : 0.5],
      [-L + 0.25, W * 0.96, 0.14, B * 0.82],
      [-L + 0.76, W, 0.15, B + 0.035],
      [-0.86, 0.96 * W, 0.16, B],
      [0, 0.942 * W, 0.16, B - 0.04],
      [L - 0.91, W, 0.16, B + 0.08],
      [L - 0.24, W, 0.18, B + 0.055],
      [L, 0.945 * W, 0.26, B],
    ],
    paint,
  );
  let roof = id === 4 ? 0.85 : 0.58,
    base = id === 1 ? -1.34 : -1.12;
  shell(
    [
      [base, 0.84 * W, B - 0.12, B],
      [0.018, 0.717 * W, B - 0.1, H - 0.02],
      [roof, 0.713 * W, B - 0.09, H],
      [L - 0.4, 0.84 * W, B - 0.06, B + 0.02],
    ],
    glass,
  );
  shell(
    [
      [-0.04, 0.63 * W, H - 0.053, H],
      [roof, 0.67 * W, H - 0.053, H + 0.025],
      [roof + 0.15, 0.655 * W, H - 0.085, H - 0.04],
    ],
    paint,
  );
  box(body, dark, 0, 0.39, L - 0.015, 1.76, 0.29, 0.09);
  box(body, dark, 0, 0.18, L - 0.055, 1.92, 0.085, 0.23);
  for (let i = -3; i <= 3; i++)
    box(body, dark, i * 0.14, 0.235, L - 0.02, 0.024, 0.18, 0.24);
  box(body, dark, 0, B - 0.14, L, 1.816, 0.2, 0.038);
  box(
    body,
    tail,
    0,
    B - 0.113,
    L + 0.024,
    id === 3 ? 0.18 : 1.71,
    0.023,
    0.014,
  );
  let plate = basic(0xffffff);
  plate.map = texture(256, 72, (c) => {
    c.fillStyle = "#15151c";
    c.fillRect(0, 0, 256, 72);
    c.fillStyle = "#ffe1a0";
    c.textAlign = "center";
    c.font = "bold 45px sans-serif";
    c.fillText("A U R A", 128, 54);
  });
  box(body, plate, 0, 0.422, L + 0.039, 0.51, 0.14, 0.012);
  if (id === 3) {
    for (let side of [-1, 1]) {
      box(body, dark, 0.22 * side, H + 0.02, 0.33, 0.236, 0.023, 0.62);
      box(body, dark, 0.22 * side, B + 0.022, -1.56, 0.234, 0.027, 0.76);
    }
    box(body, paint, 0, B + 0.053, L - 0.12, 1.81, 0.098, 0.19);
  }
  if (id === 1) {
    for (let sign of [-1, 1]) {
      let fin = box(
        body,
        dark,
        sign * 0.64,
        B + 0.138,
        L - 0.62,
        0.05,
        0.32,
        0.83,
      );
      fin.rotation.x = 0.18;
      box(body, dark, sign * 0.975, 0.55, 0.52, 0.135, 0.31, 0.87);
    }
  }
  if (id === 4)
    for (let sign of [-1, 1]) {
      box(body, paint, sign * 0.74, (H + B) / 2, 0.02, 0.055, H - B, 0.103);
      for (let z of [-0.29, 0.82])
        box(body, rim, sign * 0.93, B - 0.12, z, 0.03, 0.048, 0.236);
    }
  let wheels = [];
  for (let sign of [-1, 1]) {
    let pillar = box(
      body,
      paint,
      sign * 0.66 * W,
      (H + B) / 2,
      roof + (L - 0.4 - roof) / 2,
      0.123,
      0.085,
      Math.hypot(H - B, L - 0.4 - roof),
    );
    pillar.rotation.x = Math.atan2(H - B, L - 0.4 - roof);
    box(body, paint, sign * 0.705 * W, (H + B) / 2, 0.33, 0.046, H - B, 0.09);
    box(body, dark, sign * 0.967 * W, 0.155, 0, 0.115, 0.117, 2.77);
    box(body, paint, sign * W, B + 0.08, -0.6, 0.27, 0.1, 0.164);
    box(body, glass, sign * W, B + 0.08, -0.51, 0.216, 0.071, 0.017);
    for (let i = 0; i < (id === 3 ? 3 : 2); i++)
      box(
        body,
        tail,
        sign * (id === 3 ? 0.49 + i * 0.15 : 0.65),
        B - (id === 3 ? 0.146 : 0.112 + i * 0.066),
        L + 0.031,
        id === 3 ? 0.092 : 0.433,
        id === 3 ? 0.118 : 0.037,
        0.024,
      );
    box(
      body,
      front,
      sign * 0.616,
      0.477 + (long ? 0.24 : 0),
      -L,
      0.359,
      0.056,
      0.051,
    );
    box(body, back, sign * 0.37, 0.426, L + 0.034, 0.12, 0.033, 0.016);
    mesh(
      body,
      new T.CylinderGeometry(0.105, 0.105, 0.19, 24),
      rim,
      sign * 0.673,
      0.308,
      L - 0.018,
    ).rotation.x = Math.PI / 2;
    mesh(
      body,
      new T.CircleGeometry(0.083, 20),
      rubber,
      sign * 0.673,
      0.308,
      L + 0.081,
    );
    for (let axle of [-1, 1]) {
      let pivot = new T.Group(),
        wheel = new T.Group();
      root.add(pivot);
      pivot.add(wheel);
      pivot.position.set(sign * (W - 0.113), 0.345, axle * (L - 0.84));
      wheels.push({ pivot, wheel, axle, sign });
      for (let [r, m, offset, depth] of [
        [0.351, rubber, 0, 0.266],
        [0.272, rim, 0.135, 0.012],
        [0.246, dark, 0.145, 0.012],
        [0.069, rim, 0.172, 0.047],
      ]) {
        mesh(
          wheel,
          new T.CylinderGeometry(r, r, depth, 36),
          m,
          sign * offset,
          0,
          0,
        ).rotation.z = Math.PI / 2;
      }
      for (let j = 0; j < 7; j++) {
        let a = (j * 6.283) / 7;
        box(
          wheel,
          rim,
          sign * 0.163,
          Math.cos(a) * 0.143,
          Math.sin(a) * 0.143,
          0.022,
          0.229,
          0.032,
        ).rotation.x = a + 0.17;
      }
    }
  }
  if (id === 1 || id === 0) {
    for (let s of [-1, 1])
      box(body, dark, s * 0.52, B + 0.096, L - 0.25, 0.042, 0.175, 0.092);
    box(body, id ? dark : paint, 0, B + 0.176, L - 0.254, 1.93, 0.046, 0.25);
  }
  return { root, body, wheels, paint, tail, front, back };
}
