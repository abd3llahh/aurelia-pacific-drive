export const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
  mix = (a, b, t) => a + (b - a) * t;
export const fleet = [
  ["SERRA", "V12", "Supercar", 87, 11, 1.07, 2.02, 4.6, 1.19],
  ["ION", "X1", "Hypercar", 104, 14, 1.14, 2.1, 4.9, 1.09],
  ["REI", "36", "Sports coupe", 73, 9, 1.03, 1.89, 4.35, 1.31],
  ["BISON", "GT", "Muscle car", 79, 10, 0.84, 2, 4.91, 1.37],
  ["VANTA", "S4", "Performance sedan", 68, 8, 0.98, 1.94, 5, 1.49],
];
export const xs = [0, 140, 280, 420],
  zs = [140, 0, -140, -280, -420];
export const roads = [],
  blocks = [];
export const height = (x) =>
  15 - 15 * Math.cos(Math.PI * clamp((x - 445) / 200, 0, 1));
export function road(points, w = 10) {
  for (let i = 1; i < points.length; i++) {
    let [x, z] = points[i - 1],
      [u, v] = points[i],
      l = Math.hypot(u - x, v - z);
    roads.push({ x, z, u, v, l, w, dx: (u - x) / l, dz: (v - z) / l });
  }
}
for (let x of xs)
  road(
    [
      [x, 155],
      [x, -435],
    ],
    x === 280 ? 15 : 10,
  );
for (let z of zs)
  road([
    [-12, z],
    [435, z],
  ]);
export function near(x, z) {
  let best = Infinity,
    r;
  for (let a of roads) {
    let t = clamp((x - a.x) * a.dx + (z - a.z) * a.dz, 0, a.l),
      u = a.x + t * a.dx,
      v = a.z + t * a.dz,
      d = Math.hypot(x - u, z - v) - a.w;
    if (d < best) {
      best = d;
      r = { ...a, u, v, d };
    }
  }
  return r;
}
export const courses = [
  [
    "Waterfront sprint",
    [
      [4, 112],
      [4, -140],
      [4, -277],
      [140, -276],
      [276, -276],
      [276, 0],
      [276, 124],
    ],
  ],
  [
    "Marina circuit",
    [
      [4, 100],
      [4, -140],
      [4, -416],
      [280, -416],
      [276, -140],
      [276, 136],
      [4, 136],
      [4, 100],
    ],
  ],
  [
    "Summit time trial",
    [
      [4, 112],
      [4, -140],
      [4, -416],
      [420, -416],
      [540, -420],
      [635, -365],
      [670, -230],
      [632, -45],
      [552, 90],
      [420, 140],
      [280, 140],
    ],
  ],
  ["Drift session", [[4, 112]]],
];
export function spawn(x = 4, z = 90, a = 0) {
  return {
    x,
    z,
    a,
    v: 0,
    s: 0,
    yaw: 0,
    steer: 0,
    rpm: 900,
    g: 1,
    lock: 0,
    pitch: 0,
    roll: 0,
    hit: 0,
    reverse: 0,
    slip: 0,
  };
}
export function drive(p, input, dt, id, wet, tc, abs) {
  const { gas = 0, stop = 0, turn = 0, hand = false, manual = false } = input,
    [, , , top, power, grip] = fleet[id],
    r = near(p.x, p.z);
  let v = p.v,
    b = Math.abs(v),
    off = r.d > 0;
  p.hit = Math.max(0, p.hit - dt);
  p.lock = Math.max(0, p.lock - dt);
  p.steer = mix(p.steer, turn, 1 - Math.exp(-9 * dt));
  p.reverse = stop && v < 0.3 ? p.reverse + dt : 0;
  let reverse = p.reverse > 0.24,
    braking = (stop && !reverse) || (gas && v < -0.1);
  p.brake = braking || hand;
  let ratio = [0, 0.22, 0.36, 0.51, 0.68, 0.85, 1.03];
  let rpm = 900 + (7050 * b) / (top * ratio[p.g]);
  if (!manual && !p.lock) {
    let g = p.g;
    if (rpm > 7640 && g < 6) p.g++;
    if (g > 1 && b < top * ratio[g - 1] * 0.78) p.g--;
    if (p.g !== g) p.lock = 0.17;
  }
  p.rpm = mix(p.rpm, clamp(rpm + gas * 310, 900, 8100), dt * 14);
  let mu = grip * (wet ? 0.79 : 1) * (off ? 0.55 : 1);
  let thrust =
    (gas ? gas * power * (1 - (0.48 * b) / top) : reverse ? -5 * stop : 0) *
    (p.lock ? 0 : 1);
  if (manual && gas) thrust *= 0.28 + 0.72 / p.g + (0.5 * b) / top;
  if (tc) thrust = clamp(thrust, -11 * mu, 11 * mu);
  if (v > Math.min(top, top * ratio[p.g]) || v < -12) thrust = 0;
  let drag =
    0.42 +
    0.00054 * v * v +
    (off ? 3 : 0) +
    (braking ? 13 * mu * Math.max(gas, stop) : 0) +
    (hand ? 4 : 0);
  p.v = Math.sign(v) * Math.max(0, b - dt * drag) + dt * thrust;
  if (braking && b < 0.35) p.v = 0;
  let target =
    ((p.steer * v * 0.23) / (1 + 0.022 * b ** 1.65)) *
    (hand ? 1.52 : 1) *
    (braking && !abs ? 0.42 : 1);
  p.yaw = mix(p.yaw, target, dt * (hand ? 4 : 8));
  let side = p.s - p.yaw * v * dt;
  let hold = mu * (hand ? 0.19 : 1) * (!tc && thrust > 10 * mu ? 0.57 : 1);
  let correction = clamp(side * 9, -16 * hold, 16 * hold) * dt;
  p.s = (side - correction) * Math.exp(-dt * (hand ? 0.68 : 1.85));
  p.v *= Math.exp(-dt * Math.abs(p.s * p.yaw) * 0.011);
  p.slip = Math.abs(p.s);
  p.a += p.yaw * dt;
  p.pitch = mix(p.pitch, clamp(((p.v - v) / dt) * 0.004, -0.06, 0.05), dt * 6);
  p.roll = mix(p.roll, clamp(p.yaw * v * 0.004, -0.075, 0.075), dt * 7);
  let c = Math.cos(p.a),
    s = Math.sin(p.a);
  p.x += (s * p.v + c * p.s) * dt;
  p.z += (-c * p.v + s * p.s) * dt;
  for (let [x, z, w, d] of blocks) {
    let dx = p.x - x,
      dz = p.z - z,
      ox = w + 1.25 - Math.abs(dx),
      oz = d + 1.25 - Math.abs(dz);
    if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) p.x += Math.sign(dx) * ox;
    else p.z += Math.sign(dz) * oz;
    let nx = ox < oz ? Math.sign(dx) : 0,
      nz = ox >= oz ? Math.sign(dz) : 0;
    let f = nx * s - nz * c,
      h = nx * c + nz * s,
      j = Math.min(0, f * p.v + h * p.s);
    p.v -= 1.2 * j * f;
    p.s -= 1.2 * j * h;
    if (j < -3) p.hit = 0.3;
  }
  if (p.x < -39 || p.x > 702 || p.z > 176 || p.z < -465) {
    p.x = clamp(p.x, -39, 702);
    p.z = clamp(p.z, -465, 176);
    p.v *= -0.25;
    p.s = 0;
    p.hit = 0.3;
  }
}
export function advance(event, p) {
  let path = courses[event.mode][1],
    q = path[event.index];
  if (q && Math.hypot(p.x - q[0], p.z - q[1]) < 16) event.index++;
  return event.index === path.length;
}
