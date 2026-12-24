// Living dark-folklore fantasy key art for the Gloamwick title screen.
// Paints Lowmarsh at twilight — the Wicker Concord's Grand Pharos and Wicker Kin on one bank,
// the fungal Gloamroot and Worldroot across the spillway, and an Aether Vent shimmering
// between the pollarded willow beds — then animates lantern fire, drifting spores and ripples.
const MenuArt = (() => {
  const BW = 1440, BH = 810;
  const base = document.createElement('canvas');
  base.width = BW;
  base.height = BH;
  const bx = base.getContext('2d');

  let cv = null, ctx = null, W = 0, H = 0, dpr = 1;
  let ready = false, fade = 0, jobs = null, moths = [], kiteSprite = null, flameSheet = null;
  let lastT = 0, time = 0;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const CONCORD_TEAM = ['#2c7d82', '#17484d'];
  const GLOAM_TEAM = ['#7b3860', '#481d3a'];

  const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const smooth = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  function fbm(x, y, z, oct = 4) {
    let v = 0, a = .5, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) {
      v += a * R3.noise3(x * f, y * f, z + i * 17.3);
      norm += a;
      a *= .5;
      f *= 2.03;
    }
    return v / norm;
  }

  // Organic FBM pixel-shader pass for twilight storm clouds, misty ridges, marsh banks, shoals & reflective water
  function paintLandscape() {
    const sw = 720, sh = 405;
    const sc = document.createElement('canvas');
    sc.width = sw;
    sc.height = sh;
    const sx = sc.getContext('2d'), im = sx.createImageData(sw, sh), d = im.data;

    for (let py = 0; py < sh; py++) {
      const v = py / sh;
      for (let px = 0; px < sw; px++) {
        const u = px / sw;
        const o = (py * sw + px) * 4;

        // Distant horizon ridges
        const gap = Math.exp(-Math.pow((u - .672) / .075, 2)); // open channel at the spillway weir
        const farTreeH = (.038 + fbm(u * 16 + 1.2, 2.4, 4.1, 3) * .055) * (1 - gap * .72);
        const midTreeH = (.022 + fbm(u * 28 + 5.7, 4.1, 8.6, 3) * .042) * (1 - gap * .85);
        const horizon = .485 - (u > .72 ? (u - .72) * .07 : 0);

        let r, g, b;

        if (v < horizon) {
          // --- SKY, CLOUDS & DISTANT MISTY WOODLANDS ---
          const n1 = fbm(u * 4.0 + .4, v * 3.3 + .2, 3.7, 4);
          const n2 = fbm(u * 9.5 + n1 * .85, v * 6.8 - n1 * .5, 11.2, 3);
          const cloud = clamp01((n1 * .66 + n2 * .34 - .33) * 2.4);

          // Deep twilight sky
          r = 7 + v * 17 + u * 9;
          g = 13 + v * 26 - u * 3;
          b = 22 + v * 32 + u * 8;

          // Silver-teal moonbreak high over the spillway (u = 0.67, v = 0.15)
          const dMoon = Math.hypot((u - .67) * 1.3, (v - .15) * 1.7);
          const moon = Math.pow(clamp01(1 - dMoon * 1.7), 2.3) * (1 - cloud * .45);
          r += moon * 105;
          g += moon * 145;
          b += moon * 148;

          // Cloud volume
          const hBand = clamp01(1 - Math.abs(v - .42) * 2.4);
          r += cloud * (13 + hBand * 18);
          g += cloud * (19 + hBand * 23);
          b += cloud * (25 + hBand * 24);

          // Warm golden Grand Pharos firelight under-lighting the clouds (u = 0.538, v = 0.31)
          const dLamp = Math.hypot((u - .538) * 1.35, (v - .31) * 1.65);
          const lamp = Math.pow(clamp01(1 - dLamp * 1.55), 2.1) * (.32 + .88 * cloud);
          r += lamp * 186;
          g += lamp * 116;
          b += lamp * 34;

          // Turquoise Aether mist glow rising up the spillway gap (u = 0.68, v = 0.46)
          const dAe = Math.hypot((u - .68) * 2.0, (v - .47) * 2.1);
          const ae = Math.pow(clamp01(1 - dAe * 1.4), 2.0);
          r += ae * 26;
          g += ae * 118;
          b += ae * 116;

          // Gloamroot violet-magenta & chartreuse spore aura on the right clouds (u = 0.88, v = 0.36)
          const dGl = Math.hypot((u - .88) * 1.25, (v - .37) * 1.4);
          const gl = Math.pow(clamp01(1 - dGl * 1.35), 2.0) * (.38 + .78 * cloud);
          r += gl * 98;
          g += gl * 38;
          b += gl * 96;

          // Distant misty treeline layers
          if (v > horizon - farTreeH) {
            const fogT = smooth(horizon - farTreeH, horizon, v);
            const tr = lerp(13, 22, fogT), tg = lerp(28, 44, fogT), tb = lerp(34, 48, fogT);
            const edge = smooth(horizon - farTreeH, horizon - farTreeH + .005, v);
            r = lerp(r, tr, edge * .88);
            g = lerp(g, tg, edge * .88);
            b = lerp(b, tb, edge * .88);
          }
          if (v > horizon - midTreeH) {
            const edge = smooth(horizon - midTreeH, horizon - midTreeH + .004, v);
            const rightTint = smooth(.65, .85, u);
            r = lerp(r, lerp(11, 20, rightTint), edge * .94);
            g = lerp(g, lerp(23, 18, rightTint), edge * .94);
            b = lerp(b, lerp(27, 28, rightTint), edge * .94);
          }

          // Horizon marsh mist veil
          const hMist = Math.pow(clamp01(1 - Math.abs(v - horizon) / .055), 1.8);
          r = lerp(r, 34 + ae * 25, hMist * .34);
          g = lerp(g, 66 + ae * 45, hMist * .34);
          b = lerp(b, 70 + ae * 42, hMist * .34);
        } else {
          // --- MARSHLAND BANKS, ORGANIC SHORELINES, SHOALS & WATER ---
          const depthV = (v - horizon) / (1 - horizon); // 0 at horizon -> 1 at bottom foreground
          const perspective = .35 + depthV * 1.45;
          const nShore = fbm(u * 11, v * 15, 6.2, 4) - .5;
          const nFine = fbm(u * 34 / perspective, v * 46 / perspective, 19.4, 3);
          const nTurf = fbm(u * 18 / perspective, v * 26 / perspective, 2.8, 4);

          // Winding spillway channel center & half-width
          const center = .674 - depthV * .045 + (fbm(v * 5.2, 1.7, 9.1, 3) - .5) * .065;
          const halfW = .044 + depthV * .095 + nShore * .048;
          let signedWater = halfW - Math.abs(u - center); // > 0 in water, < 0 on banks

          // Secondary dark eel-pond cove on the far lower-left (under the menu buttons!)
          const leftPond = .18 - Math.hypot((u - .16) * .75, (v - .86) * 1.25) + nShore * .045;
          signedWater = Math.max(signedWater, leftPond);

          // Mid-stream peat & rock shoal around the Aether Vent (u = 0.682, v = 0.725)
          const dShoal = Math.hypot((u - .682) * 2.1, (v - .728) * 5.2) - nShore * .06;
          if (dShoal < .115) signedWater = Math.min(signedWater, dShoal - .092);

          const isRight = u > center;

          // Land colour (Concord mossy turf & warm lamp-lit sedge vs Gloamroot plum-peat, moss & mycelium)
          let lr, lg, lb;
          if (!isRight && dShoal >= .115) {
            const moss = smooth(.36, .68, nTurf);
            const sedge = smooth(.58, .82, nFine);
            lr = lerp(20, 44, moss) + sedge * 22;
            lg = lerp(33, 64, moss) + sedge * 24;
            lb = lerp(28, 36, moss) + sedge * 8;
            // Warm golden Lamphouse & sentry lantern bounce light on the Concord bank
            const dWarm = Math.hypot((u - .535) * 1.5, (v - .67) * 1.3);
            const warm = Math.pow(clamp01(1 - dWarm * 1.9), 1.8);
            lr += warm * 54;
            lg += warm * 36;
            lb += warm * 10;
          } else if (dShoal < .115) {
            // Wet mineral-and-aether shoal
            lr = 22 + nFine * 20;
            lg = 46 + nFine * 36;
            lb = 48 + nFine * 36;
          } else {
            // Gloamroot bank: rich dark forest-loam, mossy hummocks & faint bioluminescent mycelium veins
            const loam = smooth(.32, .68, nTurf);
            const moss = smooth(.52, .80, nFine);
            lr = lerp(23, 42, loam) + moss * 16;
            lg = lerp(18, 46, loam) + moss * 28;
            lb = lerp(29, 34, loam) - moss * 4;
            const dBio = Math.hypot((u - .82) * 1.4, (v - .68) * 1.3);
            const bio = Math.pow(clamp01(1 - dBio * 1.8), 1.9);
            lr += bio * 28;
            lg += bio * 36;
            lb += bio * 18;
          }

          // Wet shoreline mud rim & reed shadow
          const mud = smooth(-.026, -.002, signedWater);
          lr = lerp(lr, 19 + nFine * 10, mud * .65);
          lg = lerp(lg, 24 + nFine * 12, mud * .65);
          lb = lerp(lb, 22 + nFine * 10, mud * .65);

          // Dark marsh water with organic ripples & reflected lights
          const ripple = fbm(u * 28, v * 95, 14.2, 3);
          let wr = 8 + (1 - depthV) * 8 + ripple * 6;
          let wg = 20 + (1 - depthV) * 16 + ripple * 12;
          let wb = 25 + (1 - depthV) * 18 + ripple * 13;

          // Reflected golden Pharos light in the left-center water
          const rLamp = Math.pow(clamp01(1 - Math.hypot((u - .575) * 2.5, (v - .64) * 2.1) * 1.5), 2.0) * (.55 + .7 * ripple);
          wr += rLamp * 115; wg += rLamp * 74; wb += rLamp * 20;

          // Reflected turquoise Aether Vent glow focused around the mid-stream vent
          const rAe = Math.pow(clamp01(1 - Math.hypot((u - .682) * 3.1, (v - .745) * 3.6) * 1.35), 2.0) * (.6 + .7 * ripple);
          wr += rAe * 30; wg += rAe * 132; wb += rAe * 126;

          // Faint pier-lantern reflections just below the spillway weir
          const rWeir = Math.pow(clamp01(1 - Math.hypot((u - .672) * 2.8, (v - .535) * 5.5) * 1.3), 2.0) * (.5 + .7 * ripple);
          wr += rWeir * 82; wg += rWeir * 62; wb += rWeir * 28;

          // Reflected Gloamroot magenta & chartreuse bioluminescence on the right water
          const rSeer = Math.pow(clamp01(1 - Math.hypot((u - .745) * 2.6, (v - .77) * 2.0) * 1.6), 2.0) * (.6 + .7 * ripple);
          wr += rSeer * 115; wg += rSeer * 44; wb += rSeer * 108;

          const rRoot = Math.pow(clamp01(1 - Math.hypot((u - .86) * 2.0, (v - .67) * 1.8) * 1.5), 2.0) * (.6 + .6 * ripple);
          wr += rRoot * 64; wg += rRoot * 92; wb += rRoot * 24;

          // Shallow water turquoise-foam edge transition
          const waterMask = smooth(-.005, .009, signedWater);
          const shallow = waterMask * (1 - smooth(.008, .028, signedWater)) * (.4 + .6 * nFine);
          r = lerp(lr, wr + shallow * 24, waterMask);
          g = lerp(lg, wg + shallow * 42, waterMask);
          b = lerp(lb, wb + shallow * 38, waterMask);

          // Foreground vignette darkening at bottom edge
          const bot = smooth(.76, 1.0, v);
          r *= 1 - bot * .42;
          g *= 1 - bot * .42;
          b *= 1 - bot * .40;
        }

        // Keep left third deeply atmospheric behind the title & buttons
        const leftShade = clamp01(1 - u / .43);
        const keep = 1 - leftShade * .34;

        d[o] = Math.min(255, r * keep);
        d[o + 1] = Math.min(255, g * keep);
        d[o + 2] = Math.min(255, b * keep);
        d[o + 3] = 255;
      }
    }
    sx.putImageData(im, 0, 0);
    bx.imageSmoothingEnabled = true;
    bx.imageSmoothingQuality = 'high';
    bx.drawImage(sc, 0, 0, BW, BH);

    // Paint the arched stone-and-timber Spillway Weir across the distant channel (from "The Second Wick"!)
    paintSpillwayWeir(BW * .672, BH * .496);

    // Stepped stone dike embankment below the Grand Pharos
    paintDikeMasonry(BW * .485, BH * .545, BW * .588, BH * .578, 22);

    // Silhouette weeping willows (left-center background) & twisted mossy bog-boughs (far right background)
    paintWeepingWillow(BW * .29, BH * .54, 1.05, 'rgba(13, 27, 30, 0.78)');
    paintWeepingWillow(BW * .44, BH * .51, .85, 'rgba(16, 33, 35, 0.72)');
  }

  function radialWash(x, y, rx, ry, col) {
    bx.save();
    bx.translate(x, y);
    bx.scale(1, ry / rx);
    const g = bx.createRadialGradient(0, 0, 2, 0, 0, rx);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    bx.fillStyle = g;
    bx.beginPath();
    bx.arc(0, 0, rx, 0, Math.PI * 2);
    bx.fill();
    bx.restore();
  }

  function paintMistBand(y, h, col) {
    const g = bx.createLinearGradient(0, y - h, 0, y + h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(.5, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    bx.fillStyle = g;
    bx.fillRect(0, y - h, BW, h * 2);
  }

  function paintWeepingWillow(x, y, s, col) {
    bx.save();
    bx.translate(x, y);
    bx.scale(s, s);
    bx.strokeStyle = col;
    bx.fillStyle = col;
    bx.lineCap = 'round';
    // Gnarled leaning marsh trunk
    bx.lineWidth = 9;
    bx.beginPath();
    bx.moveTo(0, 12);
    bx.quadraticCurveTo(-4, -22, 3, -52);
    bx.stroke();
    // Arching boughs & trailing weeping curtains
    for (const [bx1, by1, bx2, by2] of [[-26, -68, -46, -54], [-10, -78, -22, -74], [12, -80, 28, -70], [26, -66, 46, -52]]) {
      bx.lineWidth = 3.5;
      bx.beginPath();
      bx.moveTo(2, -48);
      bx.quadraticCurveTo(bx1 * .6, by1, bx2, by2);
      bx.stroke();
      bx.lineWidth = 1.2;
      for (let k = 0; k < 7; k++) {
        const t = k / 6;
        const tx = lerp(bx1 * .4, bx2, t);
        const ty = lerp(by1 * .85, by2, t);
        bx.beginPath();
        bx.moveTo(tx, ty);
        bx.quadraticCurveTo(tx + (k % 2 ? 3 : -3), ty + 24, tx + (k % 2 ? 5 : -2), ty + 46 + (k % 3) * 8);
        bx.stroke();
      }
    }
    bx.restore();
  }

  function paintSpillwayWeir(cx, cy) {
    bx.save();
    const w = 188, h = 24;
    // Weathered marsh-stone bridge span
    const bg = bx.createLinearGradient(0, cy - h, 0, cy + 4);
    bg.addColorStop(0, '#2d4247');
    bg.addColorStop(1, '#18282d');
    bx.fillStyle = bg;
    bx.beginPath();
    bx.moveTo(cx - w / 2 - 14, cy + 2);
    bx.lineTo(cx - w / 2, cy - h);
    bx.lineTo(cx + w / 2, cy - h);
    bx.lineTo(cx + w / 2 + 14, cy + 2);
    bx.closePath();
    bx.fill();

    // Parapet coping & tiny warm brass ward-lanterns on the bridge piers
    bx.fillStyle = '#3f575b';
    bx.fillRect(cx - w / 2 - 2, cy - h - 2.5, w + 4, 3);

    for (let i = -2; i <= 2; i++) {
      const ax = cx + i * 33;
      bx.fillStyle = '#0c1c22';
      bx.beginPath();
      bx.arc(ax, cy + 1, 10, Math.PI, 0);
      bx.fill();

      // Cascading water threads & mist at base of each sluice arch
      const fall = bx.createLinearGradient(0, cy - 5, 0, cy + 16);
      fall.addColorStop(0, 'rgba(138, 232, 224, 0.34)');
      fall.addColorStop(1, 'rgba(72, 170, 172, 0)');
      bx.fillStyle = fall;
      bx.fillRect(ax - 6, cy - 4, 12, 18);

      if (i === -1 || i === 1) {
        bx.fillStyle = '#2c3d40';
        bx.fillRect(ax + 15, cy - h - 9, 2, 7);
        radialWash(ax + 16, cy - h - 10, 14, 14, 'rgba(255, 206, 112, 0.32)');
        bx.fillStyle = '#ffe29a';
        bx.beginPath();
        bx.arc(ax + 16, cy - h - 10, 1.8, 0, Math.PI * 2);
        bx.fill();
      }
    }
    bx.restore();
  }

  function paintDikeMasonry(x0, y0, x1, y1, h) {
    bx.save();
    bx.beginPath();
    bx.moveTo(x0, y0);
    bx.quadraticCurveTo((x0 + x1) * .5, (y0 + y1) * .5 + 4, x1, y1);
    bx.lineTo(x1 - 6, y1 + h);
    bx.quadraticCurveTo((x0 + x1) * .5, (y0 + y1) * .5 + h + 4, x0 + 8, y0 + h);
    bx.closePath();
    const g = bx.createLinearGradient(x0, y0, x1, y1 + h);
    g.addColorStop(0, '#36413e');
    g.addColorStop(.55, '#4b524c');
    g.addColorStop(1, '#1a2526');
    bx.fillStyle = g;
    bx.fill();

    // Moss tufts draping over the stone coping
    bx.fillStyle = 'rgba(58, 86, 48, 0.55)';
    for (let i = 0; i < 11; i++) {
      const t = (i + .5) / 11;
      const mx = lerp(x0, x1, t), my = lerp(y0, y1, t) + 2;
      bx.beginPath();
      bx.ellipse(mx, my, 7 + (i % 3) * 3, 2.5 + (i % 2) * 1.5, .1, 0, Math.PI * 2);
      bx.fill();
    }
    bx.restore();
  }

  function sculpt(buildFn, o) {
    const m = new R3.Model();
    buildFn(m);
    const scale = o.scale || 2;
    const cv = R3.render(m, {
      portrait: o.portrait !== false,
      yaw: o.yaw || 0,
      box: o.box,
      scale,
      team: o.team || CONCORD_TEAM,
      shadow: false,
      canvas: true,
    });
    return { cv, ax: -o.box[0] * scale, ay: -o.box[1] * scale, w: cv.width, h: cv.height };
  }

  function place(sp, x, y, drawScale = 1, opts = {}) {
    const w = sp.w * drawScale, h = sp.h * drawScale;
    const dx = x - sp.ax * drawScale, dy = y - sp.ay * drawScale;

    if (opts.reflect) {
      const ry = opts.reflectY || (y + 10);
      bx.save();
      bx.globalAlpha = opts.reflectAlpha || .20;
      bx.translate(x, ry);
      bx.scale(1, -.55);
      bx.drawImage(sp.cv, -sp.ax * drawScale, -sp.ay * drawScale, w, h);
      bx.restore();
    }

    if (opts.shadow !== false) {
      bx.save();
      const sr = (opts.shadowR || 28) * drawScale;
      const sg = bx.createRadialGradient(x, y + 2, 1, x, y + 2, sr);
      sg.addColorStop(0, 'rgba(4, 9, 12, 0.68)');
      sg.addColorStop(1, 'rgba(4, 9, 12, 0)');
      bx.fillStyle = sg;
      bx.beginPath();
      bx.ellipse(x, y + 2, sr, sr * .35, 0, 0, Math.PI * 2);
      bx.fill();
      bx.restore();
    }

    if (opts.haze) {
      const tmp = document.createElement('canvas');
      tmp.width = sp.w;
      tmp.height = sp.h;
      const tx = tmp.getContext('2d');
      tx.drawImage(sp.cv, 0, 0);
      tx.globalCompositeOperation = 'source-atop';
      tx.fillStyle = opts.haze;
      tx.fillRect(0, 0, sp.w, sp.h);
      bx.drawImage(tmp, dx, dy, w, h);
    } else {
      bx.drawImage(sp.cv, dx, dy, w, h);
    }

    // Plant grass/moss blades around the base so figures sit organically inside the marsh turf
    if (opts.turf) {
      bx.save();
      const tr = (opts.shadowR || 22) * drawScale * .75;
      for (let i = 0; i < 12; i++) {
        const ox = (R3.hash3(i, x | 0, 5) - .5) * tr * 1.7;
        const oy = (R3.hash3(i, y | 0, 6) - .2) * 5;
        const bh = 6 + R3.hash3(i, x | 0, 8) * 9;
        const lean = (R3.hash3(i, y | 0, 9) - .5) * 8;
        bx.strokeStyle = opts.turf;
        bx.lineWidth = 1.4;
        bx.beginPath();
        bx.moveTo(x + ox, y + oy + 2);
        bx.quadraticCurveTo(x + ox + lean * .5, y + oy - bh * .5, x + ox + lean, y + oy - bh);
        bx.stroke();
      }
      bx.restore();
    }

    if (opts.glow) radialWash(x + (opts.gx || 0), y + (opts.gy || -30), opts.gr || 70, opts.gry || (opts.gr || 70) * .85, opts.glow);
  }

  // Natural curving pollarded willow stumps furred with white Gloamroot mycelium ("The willow beds")
  function paintWillowStump(x, y, scale, withMycelium) {
    bx.save();
    bx.translate(x, y);
    bx.scale(scale, scale);

    const sg = bx.createRadialGradient(0, 3, 2, 0, 3, 28);
    sg.addColorStop(0, 'rgba(4, 9, 11, 0.70)');
    sg.addColorStop(1, 'rgba(4, 9, 11, 0)');
    bx.fillStyle = sg;
    bx.beginPath();
    bx.ellipse(0, 3, 28, 9, 0, 0, Math.PI * 2);
    bx.fill();

    // Knotted pollarded willow bole & spreading marsh roots
    bx.fillStyle = '#33241b';
    bx.beginPath();
    bx.moveTo(-18, 5);
    bx.quadraticCurveTo(-11, -6, -12, -21);
    bx.quadraticCurveTo(-5, -28, 2, -25);
    bx.quadraticCurveTo(9, -28, 13, -20);
    bx.quadraticCurveTo(11, -6, 18, 5);
    bx.quadraticCurveTo(7, 2, 1, 6);
    bx.quadraticCurveTo(-7, 2, -18, 5);
    bx.fill();

    bx.strokeStyle = '#4e3929';
    bx.lineWidth = 1.5;
    for (const rx of [-7, -2, 3, 8]) {
      bx.beginPath();
      bx.moveTo(rx * 1.1, 3);
      bx.quadraticCurveTo(rx * .7, -10, rx * .9, -21);
      bx.stroke();
    }

    if (withMycelium) {
      const mg = bx.createRadialGradient(0, 1, 2, 0, 1, 24);
      mg.addColorStop(0, 'rgba(238, 248, 234, 0.46)');
      mg.addColorStop(.55, 'rgba(196, 228, 190, 0.18)');
      mg.addColorStop(1, 'rgba(180, 220, 180, 0)');
      bx.fillStyle = mg;
      bx.beginPath();
      bx.ellipse(0, 2, 24, 8, 0, 0, Math.PI * 2);
      bx.fill();

      // Delicate white fungal threads creeping up the bark
      bx.strokeStyle = 'rgba(238, 246, 236, 0.48)';
      bx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const sx = -11 + i * 3.1;
        bx.beginPath();
        bx.moveTo(sx, 3);
        bx.quadraticCurveTo(sx * .75, -5, sx * .85, -10 - (i % 3) * 3);
        bx.stroke();
      }
    }

    // Supple arching willow wands fanning naturally outward in the marsh breeze
    const rods = [
      [-9, -24, -44], [-6, -16, -54], [-3, -8, -60], [0, 3, -62],
      [3, 11, -58], [6, 20, -52], [9, 29, -42]
    ];
    bx.lineCap = 'round';
    rods.forEach(([rx, tipX, tipY], i) => {
      bx.strokeStyle = withMycelium && i % 2 === 0 ? '#8ea97c' : '#5e7e3c';
      bx.lineWidth = 1.5;
      bx.beginPath();
      bx.moveTo(rx, -22);
      bx.quadraticCurveTo(rx + (tipX - rx) * .32, -22 + tipY * .58, tipX, -22 + tipY);
      bx.stroke();

      // Fine drooping willow leaves
      bx.fillStyle = i & 1 ? '#4c6d33' : '#6c8e42';
      for (let k = 2; k <= 5; k++) {
        const t = k / 5.4;
        const u1 = 1 - t;
        const cx = rx + (tipX - rx) * .32, cy = -22 + tipY * .58;
        const lx = u1 * u1 * rx + 2 * u1 * t * cx + t * t * tipX;
        const ly = u1 * u1 * -22 + 2 * u1 * t * cy + t * t * (-22 + tipY);
        const side = (k + i) & 1 ? 1 : -1;
        bx.beginPath();
        bx.ellipse(lx + side * 3.6, ly + 1, 4.2, 1.15, side * .55, 0, Math.PI * 2);
        bx.fill();
      }
    });
    bx.restore();
  }

  function paintForegroundReeds() {
    const clusters = [
      { x: BW * .05, y: BH + 12, n: 18, spread: 95, h: 150, cat: 3 },
      { x: BW * .43, y: BH + 14, n: 12, spread: 65, h: 110, cat: 2 },
      { x: BW * .61, y: BH + 14, n: 10, spread: 52, h: 96, cat: 1 },
      { x: BW * .77, y: BH + 12, n: 14, spread: 70, h: 120, cat: 2 },
      { x: BW * .94, y: BH + 10, n: 22, spread: 105, h: 170, cat: 4 },
    ];
    bx.save();
    for (const c of clusters) {
      for (let i = 0; i < c.n; i++) {
        const ox = (R3.hash3(i, c.x | 0, 1) - .5) * c.spread * 2;
        const h = c.h * (.52 + R3.hash3(i, c.x | 0, 2) * .58);
        const sway = (R3.hash3(i, c.x | 0, 3) - .40) * 40;
        bx.strokeStyle = i % 3 === 0 ? '#081114' : '#102020';
        bx.lineWidth = 2 + (i % 2);
        bx.beginPath();
        bx.moveTo(c.x + ox, c.y);
        bx.quadraticCurveTo(c.x + ox + sway * .4, c.y - h * .55, c.x + ox + sway, c.y - h);
        bx.stroke();

        if (i < c.cat) {
          const tx = c.x + ox + sway * .84, ty = c.y - h * .84;
          const ang = Math.atan2(-h * .45, sway * .6) + Math.PI / 2;
          bx.save();
          bx.translate(tx, ty);
          bx.rotate(ang);
          bx.fillStyle = '#201410';
          bx.beginPath();
          bx.roundRect(-3.2, -12, 6.4, 22, 3.2);
          bx.fill();
          bx.restore();
        }
      }
    }

    // Small bioluminescent Gloamroot mushrooms nestled among the lower-right foreground reeds
    for (const [mx, my, mr, col] of [
      [BW * .89, BH * .935, 15, '#863872'],
      [BW * .915, BH * .958, 11, '#5e2650'],
      [BW * .865, BH * .966, 9.5, '#9ab83c'],
    ]) {
      radialWash(mx, my, mr * 2.2, mr * 1.4, 'rgba(205, 112, 195, 0.16)');
      bx.fillStyle = '#c8bba0';
      bx.fillRect(mx - 2, my - 2, 4, 13);
      bx.fillStyle = col;
      bx.beginPath();
      bx.ellipse(mx, my - 2, mr, mr * .44, 0, Math.PI, 0);
      bx.fill();
    }
    bx.restore();
  }

  function prepare() {
    if (jobs || ready) return;
    paintLandscape();

    const S = {};
    jobs = [
      () => { S.pharos = sculpt(m => BM.wick.hall(m, 3), { yaw: -.22, box: [-72, -126, 72, 26], scale: 1.5, team: CONCORD_TEAM }); },
      () => { S.tower = sculpt(m => BM.wick.tower(m), { yaw: -.15, box: [-38, -110, 44, 15], scale: 1.38, team: CONCORD_TEAM }); },
      () => { S.worldroot = sculpt(m => BM.gloam.hall(m, 3), { yaw: .24, box: [-74, -142, 74, 26], scale: 1.55, team: GLOAM_TEAM }); },
      () => { S.shrine = sculpt(m => BM.gloam.sanctum(m), { yaw: .18, box: [-52, -80, 52, 20], scale: 1.24, team: GLOAM_TEAM }); },
      () => {
        S.rustTree = sculpt(m => SCN.tree(m, 'rust', 1), { yaw: .2, box: [-24, -48, 24, 10], scale: 1.75 });
        S.marshTree = sculpt(m => SCN.tree(m, 'heath', 0), { yaw: -.3, box: [-24, -48, 24, 10], scale: 1.7 });
        S.vent = sculpt(m => BM.any.vent(m), { yaw: .1, box: [-46, -24, 46, 18], scale: 1.45 });
      },
      () => { S.giant = sculpt(m => M.giant(m, { act: 'idle', t: .1 }), { yaw: 1, box: [-46, -76, 46, 24], scale: 1.45, team: CONCORD_TEAM }); },
      () => { S.elder = sculpt(m => M.elder(m, { w: .24, a: -1, t: .2 }), { yaw: 2.62, box: [-34, -56, 34, 12], scale: 1.85, team: GLOAM_TEAM }); },
      () => {
        S.warrior = sculpt(m => M.warrior(m, { act: 'idle', t: .72, n: 0 }), { yaw: .58, box: [-26, -38, 26, 10], scale: 2.3, team: CONCORD_TEAM });
        if (M.swordsman) S.swordsman = sculpt(m => M.swordsman(m, { act: 'idle', t: .18, n: 0 }), { yaw: .46, box: [-26, -42, 26, 10], scale: 2.2, team: CONCORD_TEAM });
        S.weaver = sculpt(m => M.weaver(m, { act: 'idle', t: .2 }), { yaw: 1, box: [-24, -42, 24, 12], scale: 2.05, team: CONCORD_TEAM });
      },
      () => {
        S.harvesterF = sculpt(m => M.tinker(m, { w: 0, breath: .4, carry: 2, female: true }), { yaw: .68, box: [-20, -34, 20, 10], scale: 2.0, team: CONCORD_TEAM });
        S.hound = sculpt(m => M.hound(m, { w: .38, a: -1, t: .15 }), { yaw: .36, box: [-22, -28, 24, 10], scale: 1.95, team: CONCORD_TEAM });
      },
      () => {
        S.seer = sculpt(m => M.seer(m, { w: 0, a: .42, t: .2 }), { yaw: 2.66, box: [-24, -42, 24, 10], scale: 2.15, team: GLOAM_TEAM });
        S.barkhide = sculpt(m => M.barkhide(m, { w: .22, a: .18, t: .1 }), { yaw: 2.52, box: [-26, -40, 26, 10], scale: 2.05, team: GLOAM_TEAM });
        S.puffling = sculpt(m => M.puffling(m, { w: 0, a: -1, t: 0 }), { yaw: 2.3, box: [-15, -24, 15, 8], scale: 1.6, team: GLOAM_TEAM });
        if (typeof Fire !== 'undefined' && Fire.sheet) flameSheet = Fire.sheet(0);
      },
      () => {
        kiteSprite = sculpt(m => M.kite(m, { act: 'walk', t: .2 }), { yaw: .57, box: [-49, -44, 35, 8], scale: 1.32, team: CONCORD_TEAM });
        moths = [0, .16, .33, .5, .66, .83].map(t =>
          sculpt(m => M.moth(m, { w: 0, a: -1, t }), { yaw: 2.55, box: [-30, -34, 30, 4], scale: 1.42, team: GLOAM_TEAM })
        );

        // --- Composite back-to-front ---
        place(S.marshTree, BW * .40, BH * .515, 1.05, { haze: 'rgba(13, 27, 31, 0.38)', turf: '#243a2a' });
        place(S.tower, BW * .452, BH * .495, .84, { haze: 'rgba(15, 30, 36, 0.32)', shadowR: 26 });
        place(S.pharos, BW * .538, BH * .535, 1.03, {
          haze: 'rgba(18, 30, 34, 0.14)', reflect: true, reflectY: BH * .595, reflectAlpha: .17,
          glow: 'rgba(255, 196, 88, 0.30)', gy: -135, gr: 140, shadowR: 68
        });

        place(S.shrine, BW * .788, BH * .525, .85, {
          haze: 'rgba(26, 16, 34, 0.28)', glow: 'rgba(227, 107, 208, 0.18)', gy: -44, gr: 76, shadowR: 46
        });
        place(S.rustTree, BW * .952, BH * .535, 1.15, { haze: 'rgba(24, 16, 30, 0.26)' });
        place(S.worldroot, BW * .892, BH * .568, 1.07, {
          haze: 'rgba(24, 16, 32, 0.14)', reflect: true, reflectY: BH * .625, reflectAlpha: .15,
          glow: 'rgba(182, 220, 66, 0.22)', gy: -92, gr: 130, shadowR: 74, turf: '#354826'
        });

        // Soft marsh mist drifting across the spillway weir & bases of the halls
        paintMistBand(BH * .555, 34, 'rgba(34, 68, 72, 0.22)');

        // Midground titans & distant willow bed
        place(S.giant, BW * .466, BH * .628, .95, {
          haze: 'rgba(18, 28, 32, 0.14)', glow: 'rgba(255, 146, 54, 0.22)', gx: 10, gy: -36, gr: 55, shadowR: 34, turf: '#2c442c'
        });
        paintWillowStump(BW * .588, BH * .638, .78, false);

        place(S.elder, BW * .828, BH * .675, 1.03, {
          reflect: true, reflectY: BH * .705, reflectAlpha: .15,
          glow: 'rgba(180, 212, 60, 0.18)', gx: -12, gy: -52, gr: 68, shadowR: 38, turf: '#354826'
        });

        // The Aether Vent on the mid-stream shoal
        place(S.vent, BW * .682, BH * .728, .98, {
          reflect: true, reflectY: BH * .748, reflectAlpha: .28,
          glow: 'rgba(95, 224, 207, 0.34)', gy: -10, gr: 96, gry: 54, shadowR: 44
        });

        // Concord sentry company on the left-center bank
        place(S.harvesterF, BW * .480, BH * .720, .97, {
          glow: 'rgba(95, 224, 207, 0.18)', gx: -12, gy: -28, gr: 36, shadowR: 20, turf: '#2f492d'
        });
        place(S.weaver, BW * .518, BH * .700, .99, {
          glow: 'rgba(205, 238, 98, 0.26)', gx: -10, gy: -42, gr: 62, shadowR: 22, turf: '#2f492d'
        });
        if (S.swordsman) {
          place(S.swordsman, BW * .548, BH * .736, 1.0, {
            shadowR: 22, turf: '#334d2e'
          });
        }
        place(S.warrior, BW * .578, BH * .764, 1.05, {
          reflect: true, reflectY: BH * .784, reflectAlpha: .19,
          glow: 'rgba(255, 210, 112, 0.24)', gx: 14, gy: -30, gr: 48, shadowR: 24, turf: '#334d2e'
        });
        place(S.hound, BW * .610, BH * .790, .94, {
          reflect: true, reflectY: BH * .802, reflectAlpha: .17, shadowR: 18
        });

        // Pollarded willow bed on the Concord bank + sleeping Pufflings tucked under the white-furred stump
        paintWillowStump(BW * .532, BH * .856, 1.05, true);
        place(S.puffling, BW * .546, BH * .867, .60, { shadowR: 10, glow: 'rgba(195, 230, 110, 0.16)', gy: -8, gr: 22 });
        place(S.puffling, BW * .518, BH * .872, .52, { shadowR: 9 });

        // Gloamroot sentries across the spillway + willow stump with sleeping Pufflings
        place(S.barkhide, BW * .792, BH * .748, .99, {
          reflect: true, reflectY: BH * .772, reflectAlpha: .16, shadowR: 24, turf: '#364527'
        });
        place(S.seer, BW * .756, BH * .780, 1.03, {
          reflect: true, reflectY: BH * .796, reflectAlpha: .20,
          glow: 'rgba(227, 107, 208, 0.32)', gx: -16, gy: -58, gr: 66, shadowR: 22, turf: '#364527'
        });
        paintWillowStump(BW * .775, BH * .870, 1.0, true);
        place(S.puffling, BW * .761, BH * .880, .64, { shadowR: 10, glow: 'rgba(195, 230, 110, 0.18)', gy: -8, gr: 24 });

        paintMistBand(BH * .84, 42, 'rgba(18, 40, 44, 0.20)');
        paintForegroundReeds();

        ready = true;
        jobs = null;
      },
    ];
  }

  const motes = Array.from({ length: 58 }, (_, i) => {
    const kind = i < 20 ? 0 : i < 36 ? 1 : 2;
    return resetMote({ kind }, true, i);
  });

  function resetMote(p, initial, seed = 0) {
    const r = Math.random;
    p.x = p.kind === 0 ? .36 + r() * .28 : p.kind === 1 ? .59 + r() * .18 : .70 + r() * .29;
    if (r() < .25) p.x = r();
    p.y = initial ? r() : p.kind === 1 ? .74 + r() * .12 : .65 + r() * .35;
    p.vx = (r() - .48) * .014;
    p.vy = -(p.kind === 0 ? .022 + r() * .026 : p.kind === 1 ? .018 + r() * .02 : .008 + r() * .014);
    p.r = p.kind === 0 ? 1.3 + r() * 1.8 : p.kind === 1 ? 1.8 + r() * 2.4 : 1.5 + r() * 2.2;
    p.ph = seed * 1.7 + r() * 6.28;
    p.life = 5 + r() * 7;
    p.t = initial ? r() * p.life : 0;
    p.hue = p.kind === 2 && r() < .42 ? '230, 115, 214' : p.kind === 2 ? '198, 232, 92' : p.kind === 1 ? '102, 236, 220' : '255, 204, 106';
    return p;
  }

  function resize() {
    if (!cv) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }

  function glowOrb(x, y, r, rgb, alpha) {
    if (alpha <= .005) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    g.addColorStop(.45, `rgba(${rgb}, ${alpha * .38})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(now) {
    requestAnimationFrame(draw);
    const menu = document.getElementById('menu');
    if (!menu || menu.hidden || menu.dataset.screen === 'watch') {
      lastT = now;
      return;
    }
    if (!cv) {
      cv = document.getElementById('menuArt');
      if (!cv) return;
      ctx = cv.getContext('2d');
      resize();
      addEventListener('resize', resize);
    }
    if (W !== innerWidth || H !== innerHeight) resize();

    prepare();
    if (jobs && jobs.length) {
      const t0 = performance.now();
      while (jobs && jobs.length && performance.now() - t0 < 14) jobs.shift()();
    }

    const dt = Math.min(.08, (now - lastT) / 1000 || .016);
    lastT = now;
    const still = reduced();
    if (!still) time += dt;
    if (ready && fade < 1) fade = Math.min(1, fade + dt * 2.4);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const scale = Math.max(W / BW, H / BH);
    const dw = BW * scale, dh = BH * scale;
    const anchorX = W < 760 ? .68 : .56;
    const ox = (W - dw) * anchorX;
    const oy = (H - dh) * .48;
    const sx = u => ox + u * dw;
    const sy = v => oy + v * dh;

    ctx.globalAlpha = 1;
    ctx.drawImage(base, ox, oy, dw, dh);

    if (ready) {
      // Storm Kite & Duskmoths silhouetted against open twilight clouds
      if (kiteSprite) {
        const kx = sx(.455 + Math.sin(time * .28) * .018);
        const ky = sy(.215 + Math.cos(time * .42) * .012);
        const ks = scale * .86;
        ctx.save();
        ctx.globalAlpha = .88 * fade;
        ctx.drawImage(kiteSprite.cv, kx - kiteSprite.ax * ks, ky - kiteSprite.ay * ks, kiteSprite.w * ks, kiteSprite.h * ks);
        ctx.restore();
      }
      if (moths.length) {
        for (const [i, bxU, byV, sc, spd] of [[0, .815, .215, .90, 1], [1, .735, .165, .64, 1.25]]) {
          const frame = still ? 1 : Math.floor((time * 7.5 * spd + i * 3) % moths.length);
          const sp = moths[frame];
          const mx = sx(bxU + Math.sin(time * .38 * spd + i * 2) * .020);
          const my = sy(byV + Math.sin(time * .72 * spd + i) * .014);
          const ms = scale * sc;
          ctx.save();
          ctx.globalAlpha = .92 * fade;
          ctx.drawImage(sp.cv, mx - sp.ax * ms, my - sp.ay * ms, sp.w * ms, sp.h * ms);
          ctx.restore();
        }
      }

      // Live flickering fire tongue inside the Grand Pharos lantern chamber + magical light halos
      const flick1 = .86 + .09 * Math.sin(time * 7.1) + .05 * Math.sin(time * 15.3);
      const flick2 = .85 + .10 * Math.sin(time * 5.7 + 1.4) + .05 * Math.sin(time * 13.1);
      const pulseAether = .82 + .18 * Math.sin(time * 2.2);
      const pulseGloam = .80 + .20 * Math.sin(time * 1.8 + 1.1);

      if (flameSheet) {
        const fIdx = still ? 4 : Math.floor(time * 20) % 32;
        const fw = 24 * scale, fh = 34 * scale;
        ctx.save();
        ctx.globalAlpha = .88 * fade;
        ctx.drawImage(flameSheet, fIdx * 64, 0, 64, 96, sx(.538) - fw / 2, sy(.366) - fh * .82, fw, fh);
        ctx.restore();
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Grand Pharos blazing beacon halo
      glowOrb(sx(.538), sy(.358), 135 * scale, '255, 202, 98', .24 * flick1 * fade);
      glowOrb(sx(.538), sy(.358), 34 * scale, '255, 240, 180', .48 * flick1 * fade);
      // Mage Basket Maker's cane & Warrior shield lamp
      glowOrb(sx(.512), sy(.645), 42 * scale, '205, 238, 98', .25 * flick2 * fade);
      glowOrb(sx(.587), sy(.726), 34 * scale, '255, 198, 96', .22 * flick1 * fade);
      // Aether Vent turquoise shimmer & rising vapor aura
      glowOrb(sx(.682), sy(.716), 90 * scale, '82, 235, 216', .25 * pulseAether * fade);
      glowOrb(sx(.682), sy(.666 - (still ? 0 : Math.sin(time * 1.3) * .01)), 54 * scale, '120, 248, 232', .15 * pulseAether * fade);
      // Mire Seer violet-magenta spore orb & Worldroot bioluminescence
      glowOrb(sx(.744), sy(.707), 52 * scale, '232, 108, 212', .26 * pulseGloam * fade);
      glowOrb(sx(.888), sy(.468), 112 * scale, '182, 224, 72', .16 * pulseGloam * fade);

      // Animated water shimmer lines across the spillway channel
      ctx.lineCap = 'round';
      for (let i = 0; i < 24; i++) {
        const p = still ? (i * .17) % 1 : (time * .24 + i * .137) % 1;
        const u = .59 + R3.hash3(i, 4, 2) * .16;
        const v = .57 + (i / 24) * .36;
        const len = (8 + R3.hash3(i, 9, 2) * 18) * scale * Math.sin(p * Math.PI);
        const col = u < .64 ? '255, 206, 118' : u < .71 ? '104, 238, 222' : '212, 130, 208';
        ctx.strokeStyle = `rgba(${col}, ${.24 * Math.sin(p * Math.PI) * fade})`;
        ctx.lineWidth = 1.4 * scale;
        ctx.beginPath();
        const wx = sx(u) + Math.sin(time * 1.4 + i) * 4 * scale;
        const wy = sy(v);
        ctx.moveTo(wx - len, wy);
        ctx.lineTo(wx + len, wy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Drifting lantern embers, aether wisps, and bioluminescent spores
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of motes) {
      if (!still) {
        p.t += dt;
        if (p.t >= p.life || p.y < -.04) resetMote(p, false);
        p.x += (p.vx + Math.sin(time * 1.1 + p.ph) * .009) * dt;
        p.y += p.vy * dt;
      }
      const q = p.t / p.life;
      const a = Math.sin(Math.min(1, q) * Math.PI) * (.55 + .35 * Math.sin(time * 3.4 + p.ph));
      const px = p.x * W, py = p.y * H;
      glowOrb(px, py, p.r * 4.2, p.hue, a * .34);
      ctx.fillStyle = `rgba(255, 252, 236, ${a * .82})`;
      ctx.beginPath();
      ctx.arc(px, py, p.r * .72, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  requestAnimationFrame(draw);
  return {};
})();
