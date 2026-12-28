import { expand } from "./districts";
import { traffic as cars } from "./traffic";
import { audio, sound } from "./audio";
import * as T from "three";
import { world } from "./world";
import { vehicle, mat, basic, box, mesh, texture } from "./car";
import {
  fleet,
  roads,
  blocks,
  near,
  height,
  advance,
  drive,
  spawn,
  clamp,
  mix,
  courses,
} from "./sim";
let renderer = new T.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(62, 1, 0.06, 1100);
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.type = T.PCFShadowMap;
let hud = document.createElement("canvas"),
  c = hud.getContext("2d");
document.body.append(renderer.domElement, hud);
const palette = [
  "#fa421f",
  "#ffb621",
  "#4fcaff",
  "#e9eaf3",
  "#4e40cf",
  "#14db9b",
  "#30333c",
];
let cfg = {
  id: 0,
  paint: 0,
  quality: 1,
  rain: false,
  manual: false,
  tc: true,
  abs: true,
  volume: 5,
  best: {},
  cycle: false,
  day: 0,
};
try {
  Object.assign(cfg, JSON.parse(localStorage.aurelia));
} catch {}
function save() {
  try {
    localStorage.aurelia = JSON.stringify(cfg);
  } catch {}
}
let W,
  H,
  scale = 1;
function resize() {
  W = hud.width = innerWidth;
  H = hud.height = innerHeight;
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  renderer.setSize(Math.floor(W * scale), Math.floor(H * scale), false);
}
function quality() {
  renderer.shadowMap.enabled = cfg.quality >= 1;
  scale = [0.64, 0.84, 1, 1.15][cfg.quality];
  resize();
}
quality();
onresize = resize;
const city = world(scene);
expand(city);
const traffic = cars(scene);
let car,
  p = spawn(),
  mode = 0,
  event = null,
  menu = "start",
  row = 0,
  cam = 0,
  time = 0,
  day = 0.155,
  lights = false,
  keys = {},
  fps = 0;
day = [0.155, 1.35, 2.99, 4.3][cfg.day];
traffic.step(0, null, p, time);
function select() {
  if (car) {
    scene.remove(car.root);
    car.root.traverse((o) => {
      if (o.geometry && o.geometry.type !== "BoxGeometry") o.geometry.dispose();
    });
    for (let m of [car.paint, car.front, car.back, car.tail]) m.dispose();
  }
  car = vehicle(cfg.id, palette[cfg.paint]);
  scene.add(car.root);
}
select();
const beacon = new T.Group(),
  gate = basic(0x71fff0);
scene.add(beacon);
for (let i of [-1, 1]) {
  box(beacon, gate, i * 7, 3, 0, 0.19, 6, 0.19);
  box(beacon, gate, i * 7, 5, 0, 0.32, 2, 0.32);
}
box(beacon, gate, 0, 6, 0, 14.25, 0.12, 0.12);
function start() {
  menu = "";
  cam = 0;
  traffic.reset();
  history = [];
  sample = 0;
  map = false;
  p = spawn(4, 112);
  event = mode ? { index: 1, mode: mode - 1, t: -3, score: 0 } : null;
}
let map = false,
  look = 0,
  pad,
  buttons = [],
  history = [],
  replay = 0,
  sample = 0,
  notice = 0;
const modes = ["Free roam", ...courses.map((a) => a[0])];
function rows() {
  return (
    {
      start: [...modes, "Garage", "Settings"],
      pause: ["Resume", "Restart", "Garage", "Settings", "Main menu"],
      result: ["Race again", "Replay", "Main menu"],
      garage: ["Vehicle", "Paint", "Back"],
      settings: [
        "Graphics",
        "Weather",
        "Lighting",
        "Time cycle",
        "Gearbox",
        "Traction control",
        "ABS",
        "Sound",
        "Show FPS",
        "Back",
      ],
    }[menu] || []
  );
}
let parent = "start";
function change(m) {
  menu = m;
  row = 0;
  map = false;
  if (m === "start") {
    row = mode;
    event = null;
    p = spawn();
    traffic.reset();
    traffic.step(0, null, p, time);
  }
}
function adjust(dir) {
  if (menu === "garage") {
    if (!row) {
      cfg.id = (cfg.id + dir + 5) % 5;
      select();
    } else if (row === 1) {
      cfg.paint = (cfg.paint + dir + palette.length) % palette.length;
      car.paint.color.set(palette[cfg.paint]);
    }
  } else if (menu === "settings") {
    if (!row) {
      cfg.quality = (cfg.quality + dir + 4) % 4;
      quality();
    } else if (row === 2) {
      cfg.day = (cfg.day + dir + 4) % 4;
      day = [0.155, 1.35, 2.99, 4.3][cfg.day];
    } else if (row === 7) cfg.volume = (cfg.volume + dir + 11) % 11;
    else {
      let name = ["", "rain", "", "cycle", "manual", "tc", "abs", "", "fps"][
        row
      ];
      if (name) cfg[name] = !cfg[name];
    }
  }
  save();
}
function action(k) {
  if (replay) {
    replay = 0;
    return;
  }
  if (k === "Escape") {
    if (map) {
      map = false;
      return;
    }
    if (menu === "garage" || menu === "settings") change(parent);
    else if (menu === "result") change("start");
    else if (menu !== "start") change(menu ? "" : "pause");
    return;
  }
  if (menu) {
    let list = rows();
    if (k === "ArrowDown" || k === "KeyS") row = (row + 1) % list.length;
    if (k === "ArrowUp" || k === "KeyW")
      row = (row + list.length - 1) % list.length;
    if (k === "ArrowLeft" || k === "KeyA") adjust(-1);
    if (k === "ArrowRight" || k === "KeyD") adjust(1);
    if (k === "KeyG" && menu === "start") row = 5;
    if (k === "Enter" || k === "KeyG") {
      let choice = list[row];
      if (choice === "Garage" || choice === "Settings") {
        parent = menu;
        change(choice.toLowerCase());
        return;
      }
      if (choice === "Back") {
        change(parent);
        return;
      }
      if (menu === "start") {
        mode = row;
        start();
        return;
      }
      if (choice === "Main menu") {
        change("start");
        return;
      }
      if (choice === "Restart" || choice === "Race again") {
        start();
        return;
      }
      if (choice === "Replay") {
        replay = 0.001;
        return;
      }
      if (choice === "Resume") {
        change("");
        return;
      }
      adjust(1);
    }
    return;
  }
  if (k === "KeyM") map = !map;
  if (k === "KeyC") {
    cam = (cam + 1) % 5;
    notice = 1.6;
    look = 0;
  }
  if (k === "KeyL") lights = !lights;
  if (k === "KeyR") {
    let r = near(p.x, p.z);
    p = spawn(
      r.u,
      r.v,
      Math.atan2(r.dx, -r.dz) +
        (Math.sin(p.a) * r.dx - Math.cos(p.a) * r.dz < 0 ? Math.PI : 0),
    );
  }
  if (cfg.manual && ["KeyE", "KeyQ"].includes(k)) {
    p.g = clamp(p.g + (k === "KeyE" ? 1 : -1), 1, 6);
    p.lock = 0.15;
  }
}
function gamepad() {
  pad = navigator.getGamepads?.()[0];
  if (!pad) return;
  for (let [i, key] of [
    [0, "Enter"],
    [1, "Escape"],
    [2, "KeyR"],
    [3, "KeyC"],
    [4, "KeyQ"],
    [5, "KeyE"],
    [8, "KeyM"],
    [9, "Escape"],
    [12, "ArrowUp"],
    [13, "ArrowDown"],
    [14, "ArrowLeft"],
    [15, "ArrowRight"],
    [10, "KeyL"],
  ]) {
    let down = pad.buttons[i]?.pressed;
    if (down && !buttons[i]) {
      sound();
      action(key);
    }
    buttons[i] = down;
  }
}
onpointermove = (e) => {
  if (cam === 4 && !menu) look += e.movementX * 0.008;
};
onpointerdown = (e) => {
  sound();
  let k = Math.min(W / 1280, H / 720);
  if (menu && e.clientX < 460 * k) {
    let n = Math.floor((e.clientY / k - 193) / 45);
    if (n >= 0 && n < rows().length) {
      row = n;
      action("Enter");
    }
  }
};
onkeydown = (e) => {
  if (!e.repeat) {
    sound();
    action(e.code);
  }
  keys[e.code] = true;
};
onkeyup = (e) => (keys[e.code] = false);
onblur = () => {
  keys = {};
  if (!menu) change("pause");
};
function tick(dt) {
  if (menu || map) return;
  time += dt;
  notice -= dt;
  if (cam === 4) look += dt * 2.4 * (pad?.axes[2] || 0);
  traffic.step(dt, event, p, time);
  if (cfg.cycle) day += dt * 0.016;
  if (event) {
    event.t += dt;
    if (event.t < 0) return;
  }
  let input = {
    gas: +!!(keys.KeyW || keys.ArrowUp),
    stop: +!!(keys.KeyS || keys.ArrowDown),
    turn: !!(keys.KeyD || keys.ArrowRight) - !!(keys.KeyA || keys.ArrowLeft),
    hand: keys.Space,
    manual: cfg.manual,
  };
  if (pad) {
    input.gas = Math.max(input.gas, pad.buttons[7]?.value || 0);
    input.stop = Math.max(input.stop, pad.buttons[6]?.value || 0);
    if (Math.abs(pad.axes[0]) > 0.12) input.turn = pad.axes[0];
    input.hand ||= pad.buttons[0].pressed;
  }
  sample += dt;
  if (sample >= 1 / 30) {
    history.push({ ...p });
    if (history.length > 360) history.shift();
    sample = 0;
  }
  drive(p, input, dt, cfg.id, cfg.rain, cfg.tc, cfg.abs);
  if (event) {
    if (p.slip > 2 && p.v > 6) event.score += p.slip * dt * 10;
    if (event.mode === 3 ? event.t >= 60 : advance(event, p)) {
      let v = event.mode === 3 ? Math.round(event.score) : event.t;
      let old = cfg.best[mode];
      cfg.best[mode] = old ? (mode === 4 ? Math.max : Math.min)(v, old) : v;
      save();
      change("result");
    }
  }
}
let focus = new T.Vector3(),
  beam = new T.SpotLight(0xfff3e2, 1250, 76, 0.43, 0.49, 1.45),
  follow = 0;
scene.add(beam, beam.target);
function render(dt) {
  let current = p;
  if (replay) {
    replay += dt;
    p = history[Math.min(history.length - 1, Math.floor(replay * 30))] || p;
    if (replay * 30 >= history.length) replay = 0;
  }
  let { x, z, a, v } = p,
    y = height(x),
    s = Math.sin(a),
    b = Math.cos(a);
  focus.set(x, y, z);
  city.update(focus, time, day, cfg.rain, cfg.quality);
  let slope = (height(x + 1) - height(x - 1)) / 2;
  car.root.position.copy(focus);
  car.root.rotation.order = "YXZ";
  car.root.rotation.set(slope * s, -a, slope * b);
  car.body.rotation.set(p.pitch, 0, p.roll);
  car.tail.color.set(p.brake ? 0xff7861 : 0xf00023);
  car.back.color.set(v < -0.3 ? 0xffffff : 0x292929);
  let lit = lights !== Math.sin(day) < 0.03;
  beam.visible = lit;
  beam.position.set(x + s * 2, y + 0.76, z - b * 2);
  beam.target.position.set(x + s * 19, y - 1.6, z - b * 19);
  car.front.color.set(lit ? 0xfffcdc : 0x9eafbf);
  for (let { pivot, wheel, axle, sign } of car.wheels) {
    wheel.rotation.x -= menu && !replay ? 0 : (v * dt) / 0.35;
    pivot.rotation.y = axle < 0 ? -p.steer * 0.4 : 0;
    pivot.position.y =
      0.35 +
      0.012 * Math.sin((z + x + axle) * 1.6) * Math.min(1, Math.abs(v) / 15);
  }
  let view = menu === "start" || menu === "garage";
  car.root.visible = cam === 0 || cam === 4 || view || !!replay;
  if (view) {
    camera.position.set(x - 4.65, y + 1.48, z + 5.9);
    camera.lookAt(x - 1.35, y + 0.88, z - 1.19);
  } else if (replay) {
    camera.position.set(
      x + Math.sin(replay * 0.6) * 7,
      y + 1.3 + replay * 0.36,
      z + Math.cos(replay * 0.6) * 7,
    );
    camera.lookAt(x, y + 0.66, z);
  } else {
    follow = mix(follow, p.yaw * 0.12 + p.s * 0.013, 1 - Math.exp(-6 * dt));
    let angle = a + (cam === 4 ? look : cam ? 0 : -follow);
    let d =
      [6.55, 0, -1.48, -2.36, 7][cam] + (cam === 0 ? Math.abs(v) * 0.012 : 0);
    if (d > 0) {
      for (let i = 1; i < d; i += 0.5) {
        let u = x - Math.sin(angle) * i,
          v = z + Math.cos(angle) * i;
        if (
          blocks.some(
            ([X, Z, w, h]) =>
              Math.abs(X - u) < w + 0.4 && Math.abs(Z - v) < h + 0.4,
          )
        ) {
          d = Math.max(0.6, i - 0.5);
          if (d < 2.8) car.root.visible = false;
          break;
        }
      }
    }
    camera.position.set(
      x - Math.sin(angle) * d,
      y +
        [2.52, 1.13, 0.95, 0.51, 2.35][cam] -
        slope * s * d +
        p.pitch * (cam ? 1 : 3),
      z + Math.cos(angle) * d,
    );
    camera.lookAt(
      x + Math.sin(angle) * 14,
      y + 0.68 + slope * s * 14,
      z - Math.cos(angle) * 14,
    );
  }
  camera.fov = view ? 46 : 61 + Math.abs(v) * 0.275;
  camera.updateProjectionMatrix();
  let q = event && courses[event.mode][1][event.index];
  beacon.visible = !!q && !replay;
  if (q) {
    beacon.position.set(q[0], height(q[0]), q[1]);
    let prev = courses[event.mode][1][event.index - 1];
    beacon.rotation.y = Math.atan2(q[0] - prev[0], q[1] - prev[1]);
  }
  audio(
    p,
    cfg,
    (!!menu || map) && !replay,
    keys.KeyW || keys.ArrowUp || pad?.buttons[7]?.pressed,
    traffic.cars.some((o) => Math.hypot(o.x - x, o.z - z) < 15) ? 1 : 0,
  );
  renderer.render(scene, camera);
  draw(q);
  p = current;
}
const mint = "#8cffe1",
  white = "#fff",
  orange = "#ff673d";
function label(
  t,
  x,
  y,
  n,
  color = white,
  align = "left",
  weight = 700,
  italic = false,
) {
  c.font = (italic ? "italic " : "") + weight + " " + n + "px Arial,sans-serif";
  c.fillStyle = color;
  c.textAlign = align;
  c.fillText(t, x, y);
}
function fill(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function position() {
  let q = courses[event.mode][1][event.index];
  return (
    1 +
    traffic.cars
      .slice(0, 3)
      .filter(
        (o) =>
          o.done ||
          o.index > event.index ||
          (q &&
            o.index === event.index &&
            Math.hypot(o.x - q[0], o.z - q[1]) <
              Math.hypot(p.x - q[0], p.z - q[1])),
      ).length
  );
}
function radar(w, h) {
  let r = map ? 309 : 102,
    x = map ? w / 2 : 147,
    y = map ? h / 2 : h - 145,
    f = map ? 0.69 : 0.72;
  c.save();
  if (map) fill(0, 0, w, h, "#030a15ce");
  c.translate(x, y);
  c.beginPath();
  if (map) c.rect(-388, -300, 776, 600);
  else c.arc(0, 0, r, 0, 7);
  c.fillStyle = "#0e1c2bea";
  c.fill();
  c.strokeStyle = "#fff7";
  c.lineWidth = 2;
  c.stroke();
  c.clip();
  c.scale(f, f);
  c.translate(map ? -310 : -p.x, map ? 140 : -p.z);
  fill(-1000, -1200, 951, 2350, "#22637d");
  for (let a of roads) {
    c.lineWidth = a.w * 1.45;
    c.strokeStyle = "#687888";
    c.beginPath();
    c.moveTo(a.x, a.z);
    c.lineTo(a.u, a.v);
    c.stroke();
  }
  if (event && event.mode !== 3) {
    c.strokeStyle = mint;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(p.x, p.z);
    for (let [x, z] of courses[event.mode][1].slice(event.index)) {
      c.lineTo(x, z);
    }
    c.stroke();
    let q = courses[event.mode][1][event.index];
    if (q) fill(q[0] - 7, q[1] - 7, 14, 14, orange);
  }
  for (let o of traffic.cars.slice(0, 3))
    if (o.root.visible) fill(o.x - 4, o.z - 4, 8, 8, orange);
  if (map)
    for (let [s, x, z] of [
      ["PACIFIC", -146, -140],
      ["MARINA", 65, 68],
      ["DOWNTOWN", 165, -217],
      ["PORT", 346, -350],
      ["RIDGE", 558, -251],
      ["TUNNEL", 521, -115],
      ["GARDENS", 353, 56],
    ])
      label(s, x, z, 16, white, "center");
  c.translate(p.x, p.z);
  c.rotate(p.a);
  c.fillStyle = white;
  c.beginPath();
  c.moveTo(0, -15);
  c.lineTo(11, 12);
  c.lineTo(0, 7);
  c.lineTo(-11, 12);
  c.closePath();
  c.fill();
  c.restore();
  if (map)
    label(
      "AURELIA    /    M   CLOSE MAP",
      w / 2,
      h / 2 - 259,
      19,
      mint,
      "center",
    );
  else label("N", x, y - r + 18, 13, mint, "center");
}
function dashboard(w, h) {
  let x = w * 0.46,
    y = h + 45;
  fill(0, h - 116, w, 120, "#10121b");
  c.save();
  c.translate(x, y);
  for (let sign of [-1, 1]) {
    c.fillStyle = "#141921";
    c.beginPath();
    c.arc(sign * 111, -111, 102, 0, 7);
    c.fill();
    for (let i = 0; i <= 40; i++) {
      let a = 2.4 + i * 0.112;
      fill(
        sign * 111 + Math.cos(a) * 85,
        -111 + Math.sin(a) * 85,
        i % 5 ? 2 : 5,
        i % 5 ? 3 : 6,
        i > 34 ? orange : white,
      );
    }
    label(
      sign === 1 ? Math.round(p.rpm / 100) : Math.round(Math.abs(p.v) * 3.6),
      sign * 111,
      -105,
      42,
      white,
      "center",
    );
    label(
      sign === 1 ? "RPM ×100" : "KM/H",
      sign * 111,
      -80,
      12,
      mint,
      "center",
    );
  }
  c.rotate(p.steer * 1.55);
  c.beginPath();
  c.arc(0, 0, 212, 0, 7);
  c.lineWidth = 34;
  c.strokeStyle = "#20232b";
  c.stroke();
  fill(-8, -229, 16, 34, orange);
  fill(-202, -28, 404, 61, "#242731");
  c.restore();
  for (let a of [0, w]) {
    c.beginPath();
    c.moveTo(a, 0);
    c.lineTo(a === 0 ? 115 : w - 115, 0);
    c.lineTo(a === 0 ? 35 : w - 35, h);
    c.lineTo(a, h);
    c.fillStyle = "#171b24";
    c.fill();
  }
}
function draw(q) {
  c.clearRect(0, 0, W, H);
  let k = Math.min(W / 1280, H / 720);
  c.save();
  c.scale(k, k);
  let w = W / k,
    h = H / k;
  if (cfg.rain && !(p.x > 448 && p.x < 607 && Math.abs(p.z + 140) < 11)) {
    c.strokeStyle = "#e4f1ff66";
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < 360; i++) {
      let x = (i * 827 + time * 145) % w,
        y = (i * 567.3 + time * 920) % h;
      c.moveTo(x, y);
      c.lineTo(x + 2, y + 9 + Math.abs(p.v) * 0.16);
    }
    c.stroke();
  }
  if (menu && !replay) {
    let g = c.createLinearGradient(0, 0, w * 0.64, 0);
    g.addColorStop(0, "#060b14fa");
    g.addColorStop(0.56, "#071324ba");
    g.addColorStop(1, "#09122400");
    fill(0, 0, w, h, g);
    label(
      {
        start: "AURELIA",
        pause: "PAUSED",
        result: "FINISH",
        garage: "GARAGE",
        settings: "SETTINGS",
      }[menu],
      60,
      105,
      72,
      white,
      "left",
      1000,
      true,
    );
    label(
      menu === "result"
        ? modes[mode].toUpperCase()
        : "P A C I F I C    /    D R I V E",
      68,
      139,
      16,
      mint,
    );
    let values =
      menu === "settings"
        ? [
            ["Low", "Medium", "High", "Ultra"][cfg.quality],
            cfg.rain ? "Rain" : "Dry",
            ["Sunset", "Noon", "Dawn", "Night"][cfg.day],
            cfg.cycle,
            cfg.manual ? "Manual" : "Auto",
            cfg.tc,
            cfg.abs,
            cfg.volume,
            cfg.fps,
          ]
        : menu === "garage"
          ? [fleet[cfg.id][0], "0" + (1 + cfg.paint)]
          : [];
    rows().forEach((t, i) => {
      let y = 222 + i * 45,
        sel = row === i,
        ink = sel ? "#081420" : white;
      if (sel) fill(63, y - 29, 372, 39, mint);
      label(String(i + 1).padStart(2, "0"), 77, y, 13, sel ? ink : mint);
      label(t, 116, y, 21, ink);
      let v = values[i];
      if (typeof v === "boolean") v = v ? "On" : "Off";
      if (v !== undefined) label("‹  " + v + "  ›", 420, y, 16, ink, "right");
    });
    if (menu === "garage") {
      palette.forEach((a, i) => {
        if (i === cfg.paint) fill(65 + i * 51, 365, 47, 31, white);
        fill(68 + i * 51, 368, 41, 25, a);
      });
      let v = fleet[cfg.id];
      label(v[0] + "  " + v[1], 66, 470, 43, white, "left", 900, true);
      label(
        v[2].toUpperCase() + "    /    " + Math.round(v[3] * 3.6) + " KM/H MAX",
        67,
        503,
        16,
        mint,
      );
    }
    if (menu === "result") {
      let v =
        mode === 4
          ? Math.round(event.score) + " PTS"
          : event.t.toFixed(2) + " S";
      label(v, 65, 439, 52, white, "left", 900, true);
      label(
        (mode < 3 ? "POSITION  " + position() + " / 4     " : "") +
          "BEST  " +
          cfg.best[mode].toFixed(mode === 4 ? 0 : 2),
        68,
        479,
        19,
        mint,
      );
    }
    if (menu === "start") {
      label(
        fleet[cfg.id].slice(0, 2).join("  ") +
          "    /    " +
          fleet[cfg.id][2].toUpperCase(),
        67,
        562,
        16,
        mint,
      );
      if (cfg.best[row])
        label(
          "PERSONAL BEST     " +
            cfg.best[row].toFixed(row === 4 ? 0 : 2) +
            (row === 4 ? " PTS" : " S"),
          67,
          594,
          15,
        );
    }
    label(
      "↑ ↓   SELECT      ← →   CHANGE      ENTER   CONFIRM",
      66,
      h - 48,
      14,
    );
  } else if (replay)
    label("●   REPLAY     /     ANY KEY TO EXIT", 48, 61, 17, mint);
  else {
    if (cam === 1) dashboard(w, h);
    if (Math.abs(p.v) > 45) {
      c.strokeStyle =
        "rgba(238,246,255," + Math.min(0.17, (Math.abs(p.v) - 45) / 300) + ")";
      c.lineWidth = 1.3;
      c.beginPath();
      for (let j = 0; j < 36; j++) {
        let x =
            ((j * 947 + time * 650) % 195) * (j % 2 ? 1 : -1) + (j % 2 ? 0 : w),
          y = (j * 133) % h;
        c.moveTo(x, y);
        c.lineTo(x + (x - w / 2) * 0.08, y + (y - h / 2) * 0.08);
      }
      c.stroke();
    }
    if (cam === 2) {
      let g = c.createLinearGradient(0, h - 99, 0, h);
      g.addColorStop(0, palette[cfg.paint]);
      g.addColorStop(0.19, "#ffebcb");
      g.addColorStop(0.33, palette[cfg.paint]);
      g.addColorStop(1, "#141522");
      c.beginPath();
      c.moveTo(0, h);
      c.quadraticCurveTo(w * 0.5, h - 158, w, h);
      c.fillStyle = g;
      c.fill();
    }
    let g = c.createLinearGradient(0, h - 214, 0, h);
    g.addColorStop(0, "#0a111f00");
    g.addColorStop(1, "#030813ac");
    fill(0, h - 214, w, 214, g);
    label(
      Math.round(Math.abs(p.v) * 3.6),
      w - 109,
      h - 65,
      78,
      white,
      "right",
      900,
      true,
    );
    label("KM/H", w - 83, h - 64, 14);
    for (let i = 0; i < 35; i++)
      fill(
        w - 290 + i * 7,
        h - 48,
        5,
        7,
        i < (p.rpm / 8100) * 35 ? (i > 29 ? orange : mint) : "#fff5",
      );
    label(p.v < -0.1 ? "R" : p.g, w - 272, h - 75, 33, mint);
    label(
      (cfg.manual ? "MT" : "AT") +
        (lights ? "   ◉" : "") +
        (cfg.tc ? "   TC" : "") +
        (cfg.abs ? "   ABS" : ""),
      w - 49,
      h - 143,
      13,
      mint,
      "right",
    );
    if (event) {
      fill(25, 23, 260, 88, "#071421bf");
      label(modes[mode].toUpperCase(), 40, 51, 17, mint);
      label(
        (mode === 4 ? 60 - event.t : Math.max(0, event.t)).toFixed(2),
        40,
        93,
        34,
      );
      label(
        mode < 3
          ? position() + " / 4"
          : mode === 4
            ? Math.round(event.score) + " PTS"
            : "TIME",
        266,
        91,
        20,
        white,
        "right",
      );
      if (event.t < 0)
        label(Math.ceil(-event.t), w / 2, 245, 88, white, "center");
      if (q) {
        let ang = Math.atan2(q[0] - p.x, p.z - q[1]) - p.a;
        fill(w / 2 - 105, 25, 210, 49, "#071421cf");
        c.save();
        c.translate(w / 2 - 78, 49);
        c.rotate(ang);
        label("↑", 0, 10, 36, mint, "center");
        c.restore();
        label(
          Math.round(Math.hypot(q[0] - p.x, q[1] - p.z)) + " M",
          w / 2 - 52,
          57,
          19,
        );
        label(
          event.index + " / " + (courses[event.mode][1].length - 1),
          w / 2 + 87,
          56,
          15,
          mint,
          "right",
        );
        let path = courses[event.mode][1],
          prev = path[event.index - 1],
          next = path[event.index + 1],
          distance = Math.hypot(q[0] - p.x, q[1] - p.z);
        if (distance < 145) {
          let msg = "FINISH";
          if (next) {
            let diff =
              Math.atan2(next[0] - q[0], q[1] - next[1]) -
              Math.atan2(q[0] - prev[0], prev[1] - q[1]);
            let turn = Math.atan2(Math.sin(diff), Math.cos(diff));
            msg =
              Math.abs(turn) < 0.26
                ? "↑   STRAIGHT"
                : turn > 0
                  ? "RIGHT   ↱"
                  : "↰   LEFT";
            if (
              Math.abs(turn) > 0.7 &&
              p.v * p.v > Math.max(10, distance - 16) * 20 + 160
            )
              msg = "BRAKE   /   " + msg;
          }
          fill(
            w / 2 - 105,
            77,
            210,
            32,
            msg.includes("BRAKE") ? "#e34523e8" : "#071421cf",
          );
          label(msg, w / 2, 99, 16, white, "center");
        }
      }
    } else {
      label(
        p.x > 444
          ? "SUMMIT RIDGE"
          : p.x < 32
            ? "PACIFIC DRIVE"
            : p.x < 280
              ? "DOWNTOWN"
              : p.z < -280
                ? "PORT AURELIA"
                : "EAST GARDENS",
        43,
        57,
        22,
      );
      if (time < 10)
        label(
          "WASD   DRIVE     SPACE   DRIFT     C   CAMERA     ESC   MENU",
          w / 2,
          h - 43,
          15,
          white,
          "center",
        );
    }
    if (notice > 0)
      label(
        ["CHASE", "COCKPIT", "HOOD", "BUMPER", "FREE LOOK"][cam],
        w / 2,
        135,
        18,
        white,
        "center",
      );
    radar(w, h);
  }
  if (cfg.fps) label(fps + " FPS", w - 34, 45, 15, mint, "right");
  c.restore();
}
let last = performance.now(),
  acc = 0,
  n = 0,
  t = 0;
function frame(now) {
  gamepad();
  let delta = (now - last) / 1000;
  last = now;
  let dt = Math.min(0.1, delta);
  acc += dt;
  while (acc >= 1 / 120) {
    tick(1 / 120);
    acc -= 1 / 120;
  }
  render(dt);
  n++;
  t += delta;
  if (t >= 1) {
    fps = Math.round(n / t);
    n = 0;
    t = 0;
    if (!menu && fps > 0) {
      let max = [0.64, 0.84, 1, 1.15][cfg.quality],
        next = clamp(
          scale + (fps < 40 ? -0.08 : fps > 57 ? 0.03 : 0),
          0.48,
          max,
        );
      if (Math.abs(next - scale) > 0.01) {
        scale = next;
        resize();
      }
    }
  }
  requestAnimationFrame(frame);
}
if (location.hash === "#qa")
  window.test = {
    get state() {
      return { p, event, menu, fps, info: renderer.info.render, cfg };
    },
    tick,
    action,
    render,
    start,
    control(g, s, t) {
      keys = { KeyW: g, KeyS: s };
      p.steer = t;
    },
    courses,
  };
requestAnimationFrame(frame);
