import * as T from "three";
import { mat, basic, mesh, box, cube, texture, shade } from "./car";
import { roads, xs, zs, blocks, height, clamp } from "./sim";
let seed = 445;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export function world(scene) {
  let sun = new T.DirectionalLight(0xffdfac, 3),
    ambient = new T.HemisphereLight(0xfff1ee, 0x8583a5, 1.67);
  scene.add(sun, sun.target, ambient);
  scene.fog = new T.FogExp2(0xffc2a1, 0.0044);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -51,
    right: 51,
    top: 51,
    bottom: -51,
    near: 1,
    far: 245,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.045;
  sun.shadow.mapSize.set(1024, 1024);
  let env = texture(512, 256, (c) => {
    let g = c.createLinearGradient(0, 0, 0, 256);
    for (let [t, s] of [
      [0, "#486aae"],
      [0.38, "#aad4ff"],
      [0.49, "#fff6dd"],
      [0.5, "#55495e"],
      [0.66, "#888188"],
      [1, "#353642"],
    ])
      g.addColorStop(t, s);
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 62; i++) {
      c.fillStyle = rand() > 0.5 ? "#242c42" : "#615864";
      c.fillRect(rand() * 512, 128, rand() * 26, -rand() * 46);
    }
  });
  env.mapping = T.EquirectangularReflectionMapping;
  scene.environment = env;
  let noise = texture(512, 512, (c) => {
    let a = c.createImageData(512, 512);
    for (let i = 0; i < a.data.length; i += 4) {
      a.data[i] = rand() * 256;
      a.data[i + 1] = rand() * 256;
      a.data[i + 2] = rand() * 256;
      a.data[i + 3] = 255;
    }
    c.putImageData(a, 0, 0);
  });
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.colorSpace = T.NoColorSpace;
  let uniforms = {
    noiseMap: { value: noise },
    clock: { value: 0 },
    light: { value: 1 },
    rain: { value: 0 },
    dir: { value: new T.Vector3() },
    haze: { value: scene.fog.color },
  };
  let sky = mesh(
    scene,
    new T.SphereGeometry(780, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
 varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
 varying vec3 v;uniform float light,clock,rain;uniform vec3 dir,haze;uniform sampler2D noiseMap;
 void main(){vec3 d=normalize(v);float h=max(0.,d.y);
 vec3 col=mix(haze,vec3(.055,.24,.5)*light+vec3(.004,.006,.023),1.-exp(-h*4.6));
 vec2 p=d.xz/(.05+h)*.013+clock*.00008;
 float n=texture2D(noiseMap,p).r*.5+texture2D(noiseMap,p*2.4).r*.3+texture2D(noiseMap,p*5.).r*.2;
 col=mix(col,haze*1.27,smoothstep(.49,.74,n)*smoothstep(.0,.13,h)*.66);
 float a=length(d-dir);col+=vec3(1.,.51,.18)*light*(1.25*exp(-a*5.)+3.*exp(-a*28.)+8.*(1.-smoothstep(.032,.035,a)))*(1.-rain*.8);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  let grass = mat(0x7a8056),
    sand = mat(0xdfba89),
    sea = mat(0x247a91, 0.32, 0.21),
    concrete = mat(0xa29890),
    black = mat(0x33313c),
    stripe = basic(0xffc543),
    lamps = basic(0xffeda6);
  let ground = new T.PlaneGeometry(1100, 1100, 110, 1);
  ground.rotateX(-Math.PI / 2);
  let pa = ground.attributes.position;
  for (let i = 0; i < pa.count; i++)
    pa.setY(i, height(pa.getX(i) + 530) - 0.11);
  ground.computeVertexNormals();
  mesh(scene, ground, grass, 530, 0, -140).receiveShadow = true;
  box(scene, sand, -32, -0.48, -140, 39, 0.8, 1100);
  sea.normalMap = noise;
  sea.normalScale.set(0.095, 0.095);
  box(scene, sea, -641, -0.85, -140, 1180, 1, 1700);
  let asphalt = mat(0x494854, 0.12, 0.63);
  asphalt.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader =
      "varying vec3 wp;\n" +
      s.vertexShader.replace(
        "#include <worldpos_vertex>",
        "#include <worldpos_vertex>\nwp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;",
      );
    s.fragmentShader =
      "varying vec3 wp;uniform sampler2D noiseMap;uniform float rain,light;uniform vec3 dir;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
 #include <color_fragment>
 vec2 p=wp.xz;
 float n=texture2D(noiseMap,p*.13).r*.4+texture2D(noiseMap,p*.008).g*.35+texture2D(noiseMap,p*.0015).b*.25;
 float wet=rain*smoothstep(.37,.61,n);
 diffuseColor.rgb*=.52+n*.85-wet*.48;
 vec3 viewD=normalize(wp-cameraPosition);
 float glint=pow(max(0.,dot(reflect(viewD,vec3(0,1,0)),dir)),30.);
 float street=min(min(abs(p.x+8.5),abs(p.x-148.5)),min(abs(p.x-293.5),abs(p.x-428.5)));
 float lamp=exp(-.018*(street*street+pow(abs(mod(p.y-115.+17.5,35.)-17.5),2.)));
 diffuseColor.rgb+=vec3(1.,.77,.48)*lamp*(1.-light)*.95;
 diffuseColor.rgb+=vec3(1.,.52,.19)*glint*light*(.04+wet*.47);
 `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor-=wet*.52;",
        );
  };
  let batches = new Map(),
    chunks = [];
  function put(m, x, y, z, w, h, d, angle = 0, tilt = 0, geo = cube) {
    let key = [m.id, geo.id, Math.floor(x / 240), Math.floor(z / 240)].join();
    if (!batches.has(key)) batches.set(key, { geo, m, arr: [] });
    let o = new T.Object3D();
    o.position.set(x, y, z);
    o.rotation.order = "YXZ";
    o.rotation.set(tilt, angle, 0);
    o.scale.set(w, h, d);
    o.updateMatrix();
    batches.get(key).arr.push(o.matrix);
  }
  function flush() {
    for (let { geo, m, arr } of batches.values()) {
      let a = new T.InstancedMesh(geo, m, arr.length);
      arr.forEach((v, i) => a.setMatrixAt(i, v));
      a.castShadow = m !== asphalt && m !== stripe && m !== lamps;
      a.receiveShadow = true;
      a.computeBoundingSphere();
      chunks.push(a);
      scene.add(a);
    }
    batches.clear();
  }
  let white = mat(0xe8e4ce),
    yellow = mat(0xffbc39);
  function pavement(a) {
    let { x, z, dx, dz, l, w } = a,
      angle = Math.atan2(dx, dz);
    let parts = Math.ceil(l / 8);
    for (let i = 0; i < parts; i++) {
      let len = l / parts,
        t = (i + 0.5) * len,
        X = x + t * dx,
        Z = z + t * dz,
        Y = height(X);
      let slope = -Math.atan2(
        height(X + (dx * len) / 2) - height(X - (dx * len) / 2),
        len,
      );
      put(
        asphalt,
        X,
        Y - 0.09 + (dx === 0 ? 0.009 : 0),
        Z,
        2 * w,
        0.18,
        len / Math.cos(slope) + 0.025,
        angle,
        slope,
      );

      if (
        dx === 0
          ? zs.some((v) => Math.abs(v - Z) < 12)
          : xs.some((v) => Math.abs(v - X) < 16)
      )
        continue;
      for (let side of [-1, 1]) {
        for (let [off, m, size, length] of [
          [0.145, yellow, 0.109, len + 0.04],
          [w * 0.5, white, 0.137, 3.6],
          [w - 0.61, white, 0.18, len + 0.04],
          [w + 1.25, concrete, 2.5, len + 0.04],
        ]) {
          put(
            m,
            X + side * off * dz,
            Y + (m === concrete ? 0.038 : 0.026),
            Z - side * off * dx,
            size,
            m === concrete ? 0.16 : 0.006,
            length / Math.cos(slope),
            angle,
            slope,
          );
        }
      }
    }
  }
  roads.forEach(pavement);
  let windows = [];
  for (let j = 0; j < 5; j++) {
    let m = mat(0xffffff, 0.21, 0.37);
    m.map = texture(512, 1024, (c) => {
      c.fillStyle = ["#464355", "#2a3548", "#a69d93", "#686675", "#435164"][j];
      c.fillRect(0, 0, 512, 1024);
      for (let i = 0; i < 16; i++)
        for (let k = 0; k < 32; k++) {
          let x = i * 32,
            y = k * 32;
          c.fillStyle =
            rand() < 0.09
              ? "#ffd89a"
              : `hsl(${204 + rand() * 21},22%,${20 + rand() * 22 + k * 0.56}%)`;
          c.fillRect(x + 2, y + 2, 29, j === 2 ? 19 : 27);
          c.fillStyle = "#ffffff4a";
          c.fillRect(x, y, 1, 32);
          c.fillStyle = "#101725a0";
          c.fillRect(x, y + 30, 32, 2);
        }
    });
    m.emissiveMap = m.map;
    m.emissive.set(0xffffff);
    windows.push(m);
  }
  function solid(m, x, z, w, d, h) {
    put(m, x, h / 2, z, w, h, d);
    blocks.push([x, z, w / 2, d / 2]);
  }
  for (let x of [70, 210])
    for (let z of [70, -70, -210, -350]) {
      for (let i of [-1, 1])
        for (let k of [-1, 1]) {
          let X = x + i * 27,
            Z = z + k * 27,
            w = 34 + rand() * 12,
            d = 34 + rand() * 12,
            h = (z === 70 ? 0.26 : 1) * (23 + rand() * 88);
          solid(windows[Math.floor(rand() * 5)], X, Z, w, d, h);
          put(concrete, X, h, Z, w + 1, 0.79, d + 1);
          put(black, X, h + 2, Z, w * 0.42, 4, d * 0.5);
          put(black, X, 2.7, Z, w + 1, 5.4, d + 1);
          put(concrete, X, 5.5, Z, w + 3, 0.56, d + 3);
          for (let t = -2; t <= 2; t++)
            put(
              concrete,
              X - i * (w / 2 + 0.62),
              2.55,
              Z + t * 7,
              0.52,
              5.1,
              0.8,
            );
        }
    }
  let trunk = mat(0x785035),
    leaves = mat(0x497437);
  function palm() {
    let verts = [],
      col = [];
    for (let j = 0; j < 22; j++) {
      let a = j * 2.4,
        r = 3 + rand() * 2,
        b = rand() * 3.6;
      function point(t, s) {
        let d = r * t;
        return [
          Math.cos(a) * d - Math.sin(a) * s,
          b * t + 1.3 * Math.sin(t * 3.14) - 2.5 * t * t - Math.abs(s) * 0.57,
          Math.sin(a) * d + Math.cos(a) * s,
        ];
      }
      for (let i = 0; i < 11; i++)
        for (let sign of [-1, 1]) {
          let t = i / 11,
            w = sign * 0.49 * Math.sin(0.28 + 2.8 * t);
          let v = [
            point(t, 0),
            point(t + 0.095, 0),
            point(t + 0.12, w),
            point(t + 0.075, w),
          ];
          for (let k of [0, 1, 2, 0, 2, 3]) {
            verts.push(...v[k]);
            col.push(0.3 + b * 0.12, 0.46 + b * 0.15, 0.18);
          }
        }
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }
  let fronds = palm(),
    bark = new T.CylinderGeometry(0.13, 0.26, 1, 8);
  leaves.vertexColors = true;
  function tree(x, z) {
    let h = 6 + rand() * 6;
    blocks.push([x, z, 0.17, 0.17]);
    put(trunk, x, h / 2, z, 1, h, 1, 0, 0, bark);
    put(leaves, x, h, z, 1, 1, 1, rand() * 6, 0, fronds);
  }
  for (let z = 157; z > -445; z -= 15) {
    tree(-14 - rand() * 4, z);
    if (zs.every((k) => Math.abs(k - z) > 14)) tree(14, z);
  }
  for (let x of xs)
    for (let z = 115; z > -440; z -= 35) {
      let s = x === 0 ? -1 : 1,
        u = x + s * (x === 280 ? 16 : 11);
      put(black, u, 4.3, z, 0.135, 8.6, 0.135);
      put(black, u - s * 1.33, 8.6, z, 2.8, 0.12, 0.16);
      put(lamps, u - s * 2.55, 8.5, z, 1, 0.097, 0.44);
    }
  for (let i = 0; i < 55; i++) {
    let a = rand() * 6.28,
      x = 240 + Math.cos(a) * 690,
      z = -120 + Math.sin(a) * 660;
    if (x < -90) continue;
    let g = new T.ConeGeometry(120 + rand() * 150, 80 + rand() * 155, 11, 5);
    let p = g.attributes.position;
    for (let k = 0; k < p.count; k++)
      p.setY(k, p.getY(k) + Math.sin(p.getX(k) * 0.13) * 11);
    g.computeVertexNormals();
    mesh(scene, g, mat(0x536176), x, 22, z);
  }
  flush();
  function update(p, time, day, rain, quality) {
    let l = clamp(0.51 + Math.sin(day) * 1.3, 0.035, 1);
    uniforms.clock.value = time;
    uniforms.light.value = l;
    uniforms.rain.value = +rain;
    let direction = uniforms.dir.value
      .set(-0.32, Math.sin(day), -Math.cos(day))
      .normalize();
    scene.fog.color
      .set(0x101631)
      .lerp(
        new T.Color(0xffc399).lerp(
          new T.Color(0xb8dbf2),
          clamp(Math.sin(day) * 1.6, 0, 1),
        ),
        l,
      )
      .lerp(new T.Color(0x8392a4), rain ? 0.34 : 0);
    scene.fog.density = (rain ? 0.006 : 0.0042) + (quality === 0 ? 0.0017 : 0);
    sun.position.copy(p).addScaledVector(direction, 105);
    sun.target.position.copy(p);
    sun.intensity = direction.y > 0 ? (rain ? 1.2 : 3.4) * l : 0;
    ambient.intensity = 0.34 + l * 1.6;
    scene.environmentIntensity = 0.29 + l * 1.09;
    windows.forEach((m) => (m.emissiveIntensity = 0.42 * (1 - l)));
    sky.position.copy(p);
    for (let a of chunks) {
      let b = a.boundingSphere;
      a.visible =
        b.center.distanceTo(p) <
        b.radius +
          (a.geometry === fronds ? [110, 180, 220, 300] : [230, 330, 440, 575])[
            quality
          ];
    }
  }
  return {
    update,
    put,
    flush,
    tree,
    solid,
    pavement,
    windows,
    black,
    concrete,
    lamps,
  };
}
