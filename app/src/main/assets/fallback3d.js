/* Epic Drive Car — High-Craft Canvas 3D Perspective Fallback Engine
   Automatically engages if Three.js CDN is unreachable offline, guaranteeing 60 FPS rich 3D visuals. */
(function () {
  "use strict";

  class FallbackEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.mode = "menu";
      this.env = window.GameData.Store.getSelectedEnv();
      this.carDef = window.GameData.Store.getSelectedCar();
      this.yawAngle = 0.6;
      this.time = 0;
      this.shakeMag = 0;
      this.isDragging = false;
      this.lastDragX = 0;
      this._bindDrag();
      this.resize();
    }

    _bindDrag() {
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.mode === "race") return;
        this.isDragging = true;
        this.lastDragX = e.clientX;
      });
      window.addEventListener("pointermove", (e) => {
        if (!this.isDragging || this.mode === "race") return;
        this.yawAngle += (e.clientX - this.lastDragX) * 0.01;
        this.lastDragX = e.clientX;
      });
      window.addEventListener("pointerup", () => {
        this.isDragging = false;
      });
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = Math.floor(this.w * dpr);
      this.canvas.height = Math.floor(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    setMode(mode, carDef, envDef) {
      this.mode = mode;
      if (carDef) this.carDef = carDef;
      if (envDef) this.env = envDef;
    }

    setShowroomCar(carDef) {
      this.carDef = carDef;
    }

    setEnvironment(envDef) {
      this.env = envDef;
    }

    syncRaceState(state, dt) {
      this.lastState = state;
      this.time += dt;
      if (state.shake > this.shakeMag) this.shakeMag = state.shake;
      this.shakeMag = Math.max(0, this.shakeMag - dt * 2.5);
    }

    render(dt) {
      this.time += dt;
      if (this.mode === "menu" || this.mode === "garage") {
        if (!this.isDragging) this.yawAngle += dt * (this.mode === "garage" ? 0.55 : 0.3);
        this._renderShowroom();
      } else if (this.lastState) {
        this._renderRace(this.lastState);
      }
    }

    _renderShowroom() {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      const cx = w * (this.mode === "garage" && w > h ? 0.54 : 0.5);
      const cy = h * (this.mode === "menu" ? 0.56 : 0.54);

      // Dark studio garage gradient
      const bg = ctx.createRadialGradient(cx, cy - h * 0.14, 20, cx, cy, Math.max(w, h) * 0.78);
      bg.addColorStop(0, "#1c2b48");
      bg.addColorStop(0.45, "#0d1424");
      bg.addColorStop(1, "#05070e");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Ceiling LED light strips
      ctx.save();
      for (let i = -2; i <= 2; i++) {
        const lx = cx + i * Math.min(115, w * 0.18);
        const lGrad = ctx.createLinearGradient(lx, 0, lx, h * 0.25);
        lGrad.addColorStop(0, "rgba(180,235,255,0.45)");
        lGrad.addColorStop(1, "rgba(180,235,255,0)");
        ctx.strokeStyle = lGrad;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lx * 0.94 + cx * 0.06, 0);
        ctx.lineTo(lx, h * 0.22);
        ctx.stroke();
      }
      ctx.restore();

      // Garage back wall silhouette + neon stripes
      const wallY = cy - h * 0.05;
      ctx.strokeStyle = "rgba(0,216,255,0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, wallY - h * 0.22);
      ctx.lineTo(w, wallY - h * 0.22);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,106,0,0.32)";
      ctx.beginPath();
      ctx.moveTo(0, wallY + 20);
      ctx.lineTo(w, wallY + 20);
      ctx.stroke();

      // Glossy turntable pedestal
      const pedRx = Math.min(250, w * 0.36);
      const pedRy = pedRx * 0.25;
      const pedY = cy + h * 0.075;

      const glow = ctx.createRadialGradient(cx, pedY, pedRx * 0.1, cx, pedY, pedRx * 1.25);
      glow.addColorStop(0, (this.carDef.secondaryColor || "#ff6a00") + "44");
      glow.addColorStop(0.65, "rgba(0,216,255,0.12)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(cx, pedY, pedRx * 1.35, pedRy * 1.7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#161e2e";
      ctx.beginPath();
      ctx.ellipse(cx, pedY + 12, pedRx, pedRy, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1c2638";
      ctx.beginPath();
      ctx.ellipse(cx, pedY, pedRx, pedRy, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = this.carDef.secondaryColor || "#ff6a00";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, pedY, pedRx, pedRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Draw rotated 3D-style Hero Supercar
      const scale = Math.min(w * 0.0022, h * 0.0028) * 1.18;
      this._drawShowroomCar(cx, pedY - 22 * scale, scale, this.yawAngle, this.carDef);
    }

    _drawShowroomCar(cx, cy, s, yaw, car) {
      const ctx = this.ctx;
      const angle = Math.sin(yaw);
      const bob = Math.sin(this.time * 2.2) * 1.5;

      ctx.save();
      ctx.translate(cx, cy + bob);

      // Soft contact shadow
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.beginPath();
      ctx.ellipse(0, 44 * s, 145 * s, 32 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      const tiltX = angle * 46 * s;

      // Rear wheels
      this._drawWheel(ctx, -104 * s + tiltX * 0.25, 22 * s, 32 * s, 26 * s, car.caliperColor);
      this._drawWheel(ctx, 104 * s + tiltX * 0.25, 22 * s, 32 * s, 26 * s, car.caliperColor);

      // Main sculpted glossy body
      const bGrad = ctx.createLinearGradient(0, -68 * s, 0, 32 * s);
      bGrad.addColorStop(0, car.color);
      bGrad.addColorStop(0.55, car.color);
      bGrad.addColorStop(1, "#080b12");
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(-132 * s, 22 * s);
      ctx.lineTo(-124 * s, -12 * s);
      ctx.lineTo(-82 * s + tiltX * 0.4, -36 * s);
      ctx.lineTo(-48 * s + tiltX * 0.6, -68 * s);
      ctx.lineTo(48 * s + tiltX * 0.6, -68 * s);
      ctx.lineTo(84 * s + tiltX * 0.4, -34 * s);
      ctx.lineTo(126 * s, -10 * s);
      ctx.lineTo(132 * s, 22 * s);
      ctx.closePath();
      ctx.fill();

      // Glossy rim highlight
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 2 * s;
      ctx.stroke();

      // Racing accent trim + side splitter
      ctx.fillStyle = car.secondaryColor || "#ff6a00";
      ctx.beginPath();
      ctx.moveTo(-130 * s, 24 * s);
      ctx.lineTo(130 * s, 24 * s);
      ctx.lineTo(124 * s, 30 * s);
      ctx.lineTo(-124 * s, 30 * s);
      ctx.closePath();
      ctx.fill();

      // Center racing stripe
      ctx.beginPath();
      ctx.moveTo(-14 * s, 22 * s);
      ctx.lineTo(-10 * s + tiltX * 0.5, -66 * s);
      ctx.lineTo(10 * s + tiltX * 0.5, -66 * s);
      ctx.lineTo(14 * s, 22 * s);
      ctx.closePath();
      ctx.fill();

      // Tinted windshield canopy
      const gGrad = ctx.createLinearGradient(0, -64 * s, 0, -24 * s);
      gGrad.addColorStop(0, "#102848");
      gGrad.addColorStop(1, "#050b16");
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.moveTo(-64 * s + tiltX * 0.45, -28 * s);
      ctx.lineTo(-42 * s + tiltX * 0.62, -62 * s);
      ctx.lineTo(42 * s + tiltX * 0.62, -62 * s);
      ctx.lineTo(64 * s + tiltX * 0.45, -28 * s);
      ctx.closePath();
      ctx.fill();

      // Windshield specular glint
      ctx.strokeStyle = "rgba(180,235,255,0.5)";
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(-36 * s + tiltX * 0.6, -54 * s);
      ctx.lineTo(-8 * s + tiltX * 0.5, -34 * s);
      ctx.stroke();

      // GT Rear Wing visible above canopy
      ctx.fillStyle = "#12151c";
      ctx.fillRect(-58 * s - tiltX * 0.2, -78 * s, 10 * s, 24 * s);
      ctx.fillRect(48 * s - tiltX * 0.2, -78 * s, 10 * s, 24 * s);
      ctx.fillStyle = car.secondaryColor || "#ff6a00";
      ctx.fillRect(-86 * s - tiltX * 0.2, -84 * s, 172 * s, 10 * s);

      // Glowing cyan/white LED headlights
      ctx.save();
      ctx.shadowColor = "#00f0ff";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#e6fcff";
      ctx.beginPath();
      ctx.moveTo(-112 * s, -2 * s);
      ctx.lineTo(-68 * s, 6 * s);
      ctx.lineTo(-76 * s, 14 * s);
      ctx.lineTo(-114 * s, 8 * s);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(112 * s, -2 * s);
      ctx.lineTo(68 * s, 6 * s);
      ctx.lineTo(76 * s, 14 * s);
      ctx.lineTo(114 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    _drawWheel(ctx, x, y, rx, ry, caliperColor) {
      ctx.fillStyle = "#111318";
      ctx.beginPath();
      ctx.ellipse(x, y, rx * 0.72, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#bcc7d6";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y, rx * 0.44, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = caliperColor || "#ff6a00";
      ctx.beginPath();
      ctx.arc(x, y, ry * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    _project(wx, wz, playerX, playerZ, horizonY, fovScale, curveOffset) {
      const relZ = wz - playerZ;
      if (relZ <= 1.2) return null;
      const depth = fovScale / relZ;
      const bend = Math.pow(Math.max(0, relZ / 160), 2) * curveOffset * 14;
      const sx = this.w / 2 + (wx + bend - playerX * 0.85) * depth * 46;
      const sy = horizonY + depth * 120;
      return { x: sx, y: sy, s: depth, relZ };
    }

    _renderRace(state) {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      const env = this.env;
      const sx = (Math.random() - 0.5) * this.shakeMag * 12;
      const sy = (Math.random() - 0.5) * this.shakeMag * 8;
      const horizonY = h * 0.44 + sy;
      const fovScale = state.isNitro ? 1.06 : 1.0;
      const curveOffset = Math.sin(state.playerZ * 0.0045) * 2.2;

      ctx.save();
      ctx.translate(sx, 0);

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
      sky.addColorStop(0, env.skyTop);
      sky.addColorStop(0.55, env.skyMid);
      sky.addColorStop(1, env.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(-20, 0, w + 40, horizonY + 4);

      // Glowing Sun / Neon Horizon Halo
      const sunX = w * (env.id === "sunset" ? 0.32 : 0.68);
      const sunY = horizonY - h * env.sunY * 0.55;
      const sGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
      sGrad.addColorStop(0, env.sunColor);
      sGrad.addColorStop(0.4, env.sunColor + "55");
      sGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
      ctx.fill();

      // Environment backdrop silhouettes
      if (env.id === "neon") {
        ctx.fillStyle = "#100829";
        for (let i = 0; i < 18; i++) {
          const bx = (i / 17) * w - 20;
          const bh = 38 + ((i * 37) % 92);
          ctx.fillRect(bx, horizonY - bh, w / 16 + 4, bh);
          ctx.fillStyle = i % 2 === 0 ? "#ff2e93" : "#00f0ff";
          ctx.fillRect(bx + 6, horizonY - bh + 8, 3, bh - 12);
          ctx.fillStyle = "#100829";
        }
      } else if (env.id === "mountain") {
        ctx.fillStyle = "#48607a";
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        for (let i = 0; i <= 8; i++) {
          const mx = (i / 8) * w;
          const mh = i % 2 === 0 ? 115 : 42;
          ctx.lineTo(mx, horizonY - mh);
        }
        ctx.lineTo(w, horizonY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#eef6ff";
        for (let i = 0; i < 8; i += 2) {
          const mx = (i / 8) * w;
          ctx.beginPath();
          ctx.moveTo(mx, horizonY - 115);
          ctx.lineTo(mx - 28, horizonY - 72);
          ctx.lineTo(mx + 28, horizonY - 72);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // Sunset ocean sheen
        ctx.fillStyle = "#0e5e87";
        ctx.fillRect(0, horizonY - 12, w, 16);
      }

      // Ground
      ctx.fillStyle = env.groundColor;
      ctx.fillRect(-20, horizonY, w + 40, h - horizonY + 20);

      // Perspective Road Stripes
      const strips = 42;
      for (let i = strips; i >= 1; i--) {
        const z0 = state.playerZ + (i / strips) * 210;
        const z1 = state.playerZ + ((i - 1) / strips) * 210;
        const p0L = this._project(-9.5, z0, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        const p0R = this._project(9.5, z0, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        const p1L = this._project(-9.5, z1, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        const p1R = this._project(9.5, z1, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        if (!p0L || !p1L) continue;

        const stripeBand = Math.floor(z0 / 12) % 2 === 0;
        // Shoulder rumble curb
        ctx.fillStyle = stripeBand ? env.accentColor : "#e6e9ef";
        ctx.beginPath();
        ctx.moveTo(p0L.x - 14 * p0L.s, p0L.y);
        ctx.lineTo(p0R.x + 14 * p0R.s, p0R.y);
        ctx.lineTo(p1R.x + 14 * p1R.s, p1R.y);
        ctx.lineTo(p1L.x - 14 * p1L.s, p1L.y);
        ctx.closePath();
        ctx.fill();

        // Asphalt surface
        ctx.fillStyle = stripeBand ? env.roadColor : "#1f2230";
        ctx.beginPath();
        ctx.moveTo(p0L.x, p0L.y);
        ctx.lineTo(p0R.x, p0R.y);
        ctx.lineTo(p1R.x, p1R.y);
        ctx.lineTo(p1L.x, p1L.y);
        ctx.closePath();
        ctx.fill();

        // Lane dashes
        if (stripeBand) {
          ctx.strokeStyle = env.stripeColor;
          ctx.lineWidth = Math.max(1, 3.5 * p1L.s);
          [-3.6, 0, 3.6].forEach((lx) => {
            const a = this._project(lx, z0, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
            const b = this._project(lx, z1, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
            if (a && b) {
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          });
        }
      }

      // Draw roadside props back-to-front
      for (let i = 20; i >= 1; i--) {
        const z = Math.floor(state.playerZ / 16) * 16 + i * 16;
        [-12.5, 12.5].forEach((px) => {
          const p = this._project(px, z, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
          if (!p) return;
          if (env.id === "neon") {
            ctx.fillStyle = i % 2 === 0 ? "#ff2e93" : "#00f0ff";
            ctx.fillRect(p.x - 4 * p.s, p.y - 115 * p.s, 8 * p.s, 115 * p.s);
            ctx.fillRect(p.x - (px > 0 ? 34 : -4) * p.s, p.y - 108 * p.s, 30 * p.s, 14 * p.s);
          } else if (env.id === "mountain") {
            ctx.fillStyle = "#1d5e32";
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - 98 * p.s);
            ctx.lineTo(p.x - 28 * p.s, p.y - 8 * p.s);
            ctx.lineTo(p.x + 28 * p.s, p.y - 8 * p.s);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.strokeStyle = "#7c5333";
            ctx.lineWidth = Math.max(2, 7 * p.s);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x, p.y - 92 * p.s);
            ctx.stroke();
            ctx.fillStyle = "#2b8a3e";
            ctx.beginPath();
            ctx.ellipse(p.x, p.y - 94 * p.s, 32 * p.s, 11 * p.s, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      // Coins
      state.coins.forEach((c) => {
        if (c.collected) return;
        const p = this._project(c.x, c.z, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        if (!p || p.relZ > 200) return;
        const r = Math.max(4, 15 * p.s);
        ctx.fillStyle = "#ffd700";
        ctx.beginPath();
        ctx.arc(p.x, p.y - r * 1.1, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ff8800";
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Draw Finish Gantry if approaching
      if (state.raceDistance - state.playerZ < 200 && state.raceDistance - state.playerZ > 0) {
        const fp = this._project(0, state.raceDistance, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        if (fp) {
          const gw = 104 * fp.s;
          ctx.fillStyle = "#ff6a00";
          ctx.fillRect(fp.x - gw / 2, fp.y - 110 * fp.s, gw, 26 * fp.s);
          ctx.fillStyle = "#fff";
          ctx.font = `bold ${Math.max(9, Math.floor(18 * fp.s))}px sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText("FINISH", fp.x, fp.y - 92 * fp.s);
        }
      }

      // Traffic + AI Cars sorted far-to-near
      const vehicles = [];
      state.traffic.forEach((t) => vehicles.push({ z: t.z, x: t.x, color: t.color, isAI: false }));
      state.aiCars.forEach((a) => vehicles.push({ z: a.z, x: a.x, color: a.carDef.color, accent: a.carDef.secondaryColor, isAI: true, nitro: a.nitroActive }));
      vehicles.sort((a, b) => b.z - a.z);

      vehicles.forEach((v) => {
        const p = this._project(v.x, v.z, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        if (!p || p.relZ > 210) return;
        this._drawRearCar(ctx, p.x, p.y, Math.min(2.2, p.s * 1.1), v.color, v.accent || "#ff2233", v.nitro, false, 0);
      });

      // Player car at bottom center
      const pX = w / 2 + state.playerX * 14;
      const pY = h - 108;
      this._drawRearCar(ctx, pX, pY, 1.38, this.carDef.color, this.carDef.secondaryColor, state.isNitro, state.isBraking, state.steerVisual);

      ctx.restore();
    }

    _drawRearCar(ctx, x, y, s, color, accent, nitro, braking, steer) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(steer * 0.08);

      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      ctx.beginPath();
      ctx.ellipse(0, 12 * s, 54 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tires
      ctx.fillStyle = "#111";
      ctx.fillRect(-46 * s, -8 * s, 14 * s, 20 * s);
      ctx.fillRect(32 * s, -8 * s, 14 * s, 20 * s);

      // Body
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-48 * s, 6 * s);
      ctx.lineTo(-42 * s, -18 * s);
      ctx.lineTo(-26 * s, -36 * s);
      ctx.lineTo(26 * s, -36 * s);
      ctx.lineTo(42 * s, -18 * s);
      ctx.lineTo(48 * s, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Rear glass
      ctx.fillStyle = "#0a182d";
      ctx.beginPath();
      ctx.moveTo(-26 * s, -22 * s);
      ctx.lineTo(-20 * s, -33 * s);
      ctx.lineTo(20 * s, -33 * s);
      ctx.lineTo(26 * s, -22 * s);
      ctx.closePath();
      ctx.fill();

      // Spoiler
      ctx.fillStyle = accent || "#ff6a00";
      ctx.fillRect(-44 * s, -26 * s, 88 * s, 5 * s);

      // Taillights
      ctx.save();
      ctx.shadowColor = "#ff2233";
      ctx.shadowBlur = braking ? 20 : 10;
      ctx.fillStyle = braking ? "#ff5566" : "#ff1f3d";
      ctx.fillRect(-38 * s, -12 * s, 22 * s, 6 * s);
      ctx.fillRect(16 * s, -12 * s, 22 * s, 6 * s);
      ctx.restore();

      // Twin Bright Blue Nitro Exhaust Flames
      if (nitro) {
        const flicker = 0.8 + Math.random() * 0.45;
        [-18, 18].forEach((fx) => {
          const grad = ctx.createRadialGradient(fx * s, 10 * s, 2, fx * s, 32 * s * flicker, 28 * s * flicker);
          grad.addColorStop(0, "#ffffff");
          grad.addColorStop(0.28, "#7ef9ff");
          grad.addColorStop(0.65, "#007bff");
          grad.addColorStop(1, "rgba(0,110,255,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo((fx - 10) * s, 4 * s);
          ctx.lineTo((fx + 10) * s, 4 * s);
          ctx.lineTo(fx * s, 66 * s * flicker);
          ctx.closePath();
          ctx.fill();
        });
      }

      ctx.restore();
    }
  }

  window.FallbackEngine = FallbackEngine;
})();
