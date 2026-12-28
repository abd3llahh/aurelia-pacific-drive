import * as T from "three";
import { mesh, box, mat, basic } from "./car";
import { height, courses, advance, drive, spawn, clamp } from "./sim";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export function traffic(scene) {
  const cars = [];
  for (let i = 0; i < 23; i++) {
    let root = new T.Group(),
      parts = [];
    function part(x, y, z, w, h, d, color) {
      let g;
      if (w === 0.27) {
        g = new T.CylinderGeometry(h / 2, h / 2, w, 16);
        g.rotateZ(Math.PI / 2);
      } else {
        g = new T.BoxGeometry(w, h, d);
        let v = g.attributes.position;
        for (let n = 0; n < v.count; n++)
          if (v.getY(n) > 0) {
            if (y === 1.08) {
              v.setZ(n, v.getZ(n) * 0.68);
              v.setX(n, v.getX(n) * 0.91);
            }
            if (y === 0.59)
              v.setY(n, v.getY(n) - Math.max(0, -v.getZ(n) * 0.065));
          }
      }
      g.translate(x, y, z);
      let col = new T.Color(color),
        arr = [];
      for (let j = 0; j < g.attributes.position.count; j++)
        arr.push(...col.toArray());
      g.setAttribute("color", new T.Float32BufferAttribute(arr, 3));
      parts.push(g);
    }
    let body = [
      0x00b8e6, 0xefbc1f, 0xaa64ec, 0xd2deea, 0x455868, 0x6a2434, 0x19242f,
    ][i % 7];
    part(0, 0.59, 0, 1.91, 0.67, 4.43, body);
    part(0, 1.08, 0.16, 1.61, 0.57, 2.46, 0x17283c);
    part(0, 1.4, 0.21, 1.53, 0.074, 1.73, body);
    for (let s of [-1, 1]) {
      part(0.66 * s, 0.72, 2.23, 0.47, 0.136, 0.054, 0xff1122);
      part(0.66 * s, 0.73, -2.23, 0.5, 0.15, 0.05, 0xffffff);
      for (let a of [-1, 1]) {
        part(0.87 * s, 0.314, a * 1.35, 0.27, 0.62, 0.66, 0x121215);
        part(0.881 * s, 0.314, a * 1.35, 0.27, 0.39, 0.4, 0xb4b4bf);
      }
    }
    let m = mat(0xffffff, 0.25, 0.36);
    m.vertexColors = true;
    mesh(root, mergeGeometries(parts), m);
    scene.add(root);
    cars.push({ root, i });
  }
  function reset() {
    for (let i = 0; i < 3; i++)
      Object.assign(cars[i], {
        p: spawn([-3, 7, -4][i], [112, 120, 122][i]),
        index: 1,
        done: false,
      });
  }
  reset();
  function step(dt, event, p, time) {
    for (let o of cars) {
      let i = o.i;
      if (i < 3) {
        if (!event || event.mode > 1 || o.done) {
          o.root.visible = false;
          continue;
        }
        let q = courses[event.mode][1][o.index],
          b = o.p;
        let dx = q[0] - b.x,
          dz = q[1] - b.z,
          a = Math.atan2(dx, -dz) - b.a,
          angle = Math.atan2(Math.sin(a), Math.cos(a));
        let target =
          Math.min(40 - i * 4, 8 + Math.hypot(dx, dz) * (0.22 - i * 0.02)) /
          (1 + Math.abs(angle));
        if (event.t > 0) {
          drive(
            b,
            {
              gas: +(b.v < target),
              stop: +(b.v > target + 1),
              turn: clamp(angle * 2.4, -1, 1),
            },
            dt,
            i,
            false,
            true,
            true,
          );
          o.mode = event.mode;
          o.done = advance(o, b);
        }
        o.x = b.x;
        o.z = b.z;
        o.a = b.a;
      } else {
        let lane = (i - 3) % 4,
          s = i % 2 ? -1 : 1;
        o.x = [-4, 144, 273, 427][lane];
        o.z =
          -140 +
          s *
            (290 -
              ((time * (12 + lane * 2) +
                Math.floor((i - 3) / 4) * 116 +
                lane * 35) %
                580));
        o.a = s === 1 ? 0 : Math.PI;
      }
      let d = Math.hypot(p.x - o.x, p.z - o.z);
      o.root.visible = d < 245;
      if (d < 2.7 && Math.abs(p.v) > 5 && !p.hit) {
        p.v *= 0.49;
        p.hit = 0.3;
        p.s += o.x > p.x ? -3 : 3;
      }
      if (o.root.visible) {
        o.root.position.set(o.x, height(o.x), o.z);
        o.root.rotation.y = -o.a;
      }
    }
  }
  return { cars, step, reset };
}
