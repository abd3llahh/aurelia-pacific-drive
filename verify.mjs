import { drive, courses, spawn, advance } from "./src/sim.js";
for (let mode = 0; mode < 3; mode++) {
  let p = spawn(4, 112),
    e = { mode, index: 1 },
    i = 0;
  for (; i < 30000; i++) {
    let [x, z] = courses[mode][1][e.index],
      d = Math.hypot(x - p.x, z - p.z);
    let a = Math.atan2(x - p.x, p.z - z) - p.a,
      angle = Math.atan2(Math.sin(a), Math.cos(a));
    let target = Math.min(35, 8 + d * 0.24) / (1 + Math.abs(angle));
    drive(
      p,
      {
        gas: +(p.v < target),
        stop: +(p.v > target + 1),
        turn: Math.min(1, Math.max(-1, angle * 2.4)),
      },
      1 / 120,
      0,
      false,
      true,
      true,
    );
    if (advance(e, p)) break;
  }
  console.log(mode, i / 120, e.index);
  if (i >= 30000) throw Error("route incomplete");
}

import assert from "node:assert/strict";
import { blocks } from "./src/sim.js";
for (let car = 0; car < 5; car++) {
  const p = spawn();
  const step = (count, values = {}, manual = false) => {
    for (let i = 0; i < count; i++)
      drive(
        p,
        { gas: 0, turn: 0, stop: 0, hand: false, manual, ...values },
        1 / 120,
        car,
        false,
        true,
        true,
      );
  };
  step(480, { gas: 1 });
  assert.ok(p.v > 20 && p.g >= 2);
  step(850, { stop: 1 });
  assert.ok(p.v < 0);
  step(440, { gas: 1 });
  assert.ok(p.v > 5);
  step(75, { turn: 1, hand: true });
  assert.ok(p.slip > 2);
  console.log("Acceleration, reverse and slide passed for vehicle", car + 1);
}
const p = spawn();
blocks.push([4, 0, 5, 1]);
for (let i = 0; i < 1200; i++)
  drive(p, { gas: 1, turn: 0, manual: true }, 1 / 120, 0, false, true, true);
assert.ok(p.z >= 2.24 && p.g === 1);
console.log("Static barrier and manual gear hold passed");
