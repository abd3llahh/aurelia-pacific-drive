import { road, roads, height, blocks } from "./sim";
import { mat, basic } from "./car";
export function expand(city) {
  let { put, solid, tree, windows, black, concrete, lamps, flush, pavement } =
    city;
  let old = roads.length;
  road(
    [
      [420, -420],
      [540, -420],
      [635, -365],
      [670, -230],
      [632, -45],
      [552, 90],
      [420, 140],
    ],
    11,
  );
  road([
    [420, -140],
    [652, -140],
  ]);
  roads.slice(old).forEach((a) => {
    pavement(a);
    for (let i = 7; i < a.l - 5; i += 14) {
      let x = a.x + i * a.dx,
        z = a.z + i * a.dz;
      for (let s of [-1, 1]) {
        let X = x + a.dz * 12 * s,
          Z = z - a.dx * 12 * s;
        put(black, X, height(X) + 0.55, Z, 0.14, 1.1, 0.14);
        put(lamps, X, height(X) + 1.12, Z, 0.18, 0.13, 0.18);
      }
    }
  });
  for (let x = 450; x < 606; x += 4) {
    let h = height(x);
    put(concrete, x, h + 6.8, -140, 4.05, 1.25, 25);
    put(black, x, h + 11, -140, 4.02, 8, 24);
    for (let s of [-1, 1]) {
      put(concrete, x, h + 3, -140 + s * 11.6, 4.03, 7.3, 0.85);
      put(lamps, x, h + 5.7, -140 + s * 8, 3.97, 0.14, 0.19);
      blocks.push([x, -140 + s * 11.6, 2, 0.42]);
    }
  }
  let tile = mat(0x994d34),
    wall = mat(0xede3cf);
  for (let z of [35, 70, 105, -35, -70, -105])
    for (let x of [313, 353, 390]) {
      solid(wall, x, z, 21, 18, 6);
      put(tile, x, 6.3, z, 23, 1, 20);
      for (let s of [-1, 1]) {
        put(black, x, 3.2, z + s * 9.05, 16, 2.57, 0.17);
        tree(x - 11, z + s * 10);
      }
    }
  let cargo = [mat(0xa8391b), mat(0x205077), mat(0xc59d47)];
  for (let x = 313; x < 403; x += 19)
    for (let z = -390; z < -305; z += 7)
      solid(cargo[Math.abs((x + z) % 3)], x, z, 14, 4, 3 + Math.abs(z % 4) * 3);
  for (let x of [313, 387]) {
    for (let z of [-251, -210, -169]) solid(black, x, z, 1.5, 1.5, 15);
  }
  for (let i = 1; i <= 4; i++) {
    put(concrete, 350, i * 4, -210, 80, 0.6, 91);
    for (let s of [-1, 1])
      put(lamps, 350, i * 4 - 0.4, -210 + s * 40, 66, 0.12, 0.3);
  }
  for (let z of [-70, -210, -350, 70])
    for (let x of [70, 210]) {
      for (let s of [-1, 1]) {
        for (let a = -40; a <= 40; a += 10) {
          put(windows[1], x + s * 50, 2.43, z + a, 1, 4.56, 9.63);
          put(lamps, x + s * 50.55, 4.66, z + a, 0.07, 0.09, 8.7);
        }
      }
    }
  flush();
}
