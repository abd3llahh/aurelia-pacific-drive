let ctx,
  master,
  motor,
  whine,
  bass,
  wind,
  skid,
  rumble,
  last = 0;
export function sound() {
  if (ctx) {
    ctx.resume();
    return;
  }
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  let buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  let d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  function voice(type, hz) {
    let src = type ? ctx.createOscillator() : ctx.createBufferSource();
    if (type) src.type = type;
    else {
      src.buffer = buf;
      src.loop = true;
    }
    let f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    f.frequency.value = hz;
    g.gain.value = 0;
    src.connect(f).connect(g).connect(master);
    src.start();
    return (vol, pitch) => {
      g.gain.setTargetAtTime(vol, ctx.currentTime, 0.045);
      if (type) src.frequency.setTargetAtTime(pitch, ctx.currentTime, 0.032);
    };
  }
  motor = voice("sawtooth", 540);
  bass = voice("triangle", 260);
  whine = voice("sine", 2800);
  wind = voice("", 1250);
  skid = voice("", 5200);
  rumble = voice("", 170);
}
export function audio(p, cfg, paused, gas, nearby) {
  if (!ctx) return;
  master.gain.setTargetAtTime(
    paused ? 0 : cfg.volume * 0.055,
    ctx.currentTime,
    0.035,
  );
  let f = (p.rpm / 60) * [3, 4, 2, 2, 3][cfg.id],
    load = gas && !p.lock;
  motor(load ? 0.23 : 0.091, f);
  bass(load ? 0.36 : 0.23, f * 0.51);
  whine(load ? 0.025 : 0.004, 450 + f * 3);
  wind(0.027 + Math.abs(p.v) * 0.004 + (cfg.rain ? 0.22 : 0) + nearby * 0.19);
  skid(Math.min(0.19, Math.max(0, p.slip - 2) * 0.026));
  rumble(p.hit > 0.19 ? 2.6 : p.lock > 0.11 ? 0.91 : 0.14);
}
