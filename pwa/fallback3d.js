/* Apex Drive Car — Bright Daylight Canvas 3D Fallback Engine (Offline Resilient) */
(function () {
  "use strict";

  class FallbackEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.mode = "menu";
      this.env = window.GameData.Store.getSelectedEnv();
      this.carDef = window.GameData.Store.getSelectedCar();
      this.yawAngle = 0.52;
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

    repaintShowroomCar(paintDef) {
      this.carDef = Object.assign({}, this.carDef, { color: paintDef.hex });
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
        if (!this.isDragging) this.yawAngle += dt * (this.mode === "garage" ? 0.5 : 0.28);
        this._renderShowroom();
      } else if (this.lastState) {
        this._renderRace(this.lastState);
      }
    }

    _renderShowroom() {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      const cx = w * (this.mode === "garage" && w > h ? 0.56 : 0.5);
      const cy = h * 0.56;

      // Bright daylight architectural showroom sky
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
      sky.addColorStop(0, "#1d73c9");
      sky.addColorStop(0.6, "#7ac8f7");
      sky.addColorStop(1, "#e6f4ff");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.58);

      // Distant sunlit green hills
      ctx.fillStyle = "#488f4f";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.56);
      ctx.quadraticCurveTo(w * 0.25, h * 0.36, w * 0.5, h * 0.52);
      ctx.quadraticCurveTo(w * 0.78, h * 0.34, w, h * 0.56);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Sunlit concrete floor
      const floor = ctx.createLinearGradient(0, h * 0.54, 0, h);
      floor.addColorStop(0, "#dce5f0");
      floor.addColorStop(1, "#94a3b8");
      ctx.fillStyle = floor;
      ctx.fillRect(0, h * 0.54, w, h * 0.46);

      // Rotating pedestal
      const rx = Math.min(260, w * 0.32);
      const ry = rx * 0.22;
      const pedY = cy + h * 0.1;
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.ellipse(cx, pedY + 12, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.ellipse(cx, pedY, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.carDef.color || "#ff6a00";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, pedY, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      const s = Math.min(w * 0.0019, h * 0.0029) * 1.15;
      this._drawShowroomCar(cx, pedY - 22 * s, s, this.yawAngle, this.carDef);
    }

    _drawShowroomCar(cx, cy, s, yaw, car) {
      const ctx = this.ctx;
      const isSuv = car.bodyStyle === "suv";
      const tiltX = Math.sin(yaw) * 44 * s;
      ctx.save();
      ctx.translate(cx, cy + Math.sin(this.time * 2) * 1.5);

      ctx.fillStyle = "rgba(0,0,0,0.38)";
      ctx.beginPath();
      ctx.ellipse(0, 42 * s, 148 * s, 30 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tires
      [-104, 104].forEach((wx) => {
        ctx.fillStyle = "#12151a";
        ctx.beginPath();
        ctx.ellipse(wx * s, 22 * s, 26 * s, (isSuv ? 32 : 26) * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(wx * s, 22 * s, 14 * s, (isSuv ? 18 : 15) * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Body
      ctx.fillStyle = car.color;
      ctx.beginPath();
      if (isSuv) {
        ctx.roundRect(-124 * s, -74 * s, 248 * s, 94 * s, 14 * s);
      } else {
        ctx.moveTo(-134 * s, 22 * s);
        ctx.lineTo(-124 * s, -12 * s);
        ctx.lineTo(-82 * s + tiltX * 0.4, -36 * s);
        ctx.lineTo(-48 * s + tiltX * 0.6, -66 * s);
        ctx.lineTo(48 * s + tiltX * 0.6, -66 * s);
        ctx.lineTo(84 * s + tiltX * 0.4, -34 * s);
        ctx.lineTo(128 * s, -10 * s);
        ctx.lineTo(134 * s, 22 * s);
        ctx.closePath();
      }
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Windshield
      ctx.fillStyle = "#0e223d";
      if (isSuv) {
        ctx.fillRect(-88 * s, -62 * s, 176 * s, 32 * s);
      } else {
        ctx.beginPath();
        ctx.moveTo(-64 * s + tiltX * 0.4, -28 * s);
        ctx.lineTo(-42 * s + tiltX * 0.6, -60 * s);
        ctx.lineTo(42 * s + tiltX * 0.6, -60 * s);
        ctx.lineTo(64 * s + tiltX * 0.4, -28 * s);
        ctx.closePath();
        ctx.fill();
      }

      // Headlights
      ctx.fillStyle = "#e0f7ff";
      ctx.fillRect(-114 * s, isSuv ? -14 * s : 0, 44 * s, 10 * s);
      ctx.fillRect(70 * s, isSuv ? -14 * s : 0, 44 * s, 10 * s);

      ctx.restore();
    }

    _project(wx, wz, playerX, playerZ, horizonY, fovScale, curveOffset) {
      const relZ = wz - playerZ;
      if (relZ <= 1.2) return null;
      const depth = fovScale / relZ;
      const bend = Math.pow(Math.max(0, relZ / 160), 2) * curveOffset * 14;
      const sx = this.w / 2 + (wx + bend - playerX * 0.85) * depth * 52;
      const sy = horizonY + depth * 124;
      return { x: sx, y: sy, s: depth, relZ };
    }

    _renderRace(state) {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      const env = this.env;
      const horizonY = h * 0.42;
      const fovScale = state.isNitro ? 1.07 : 1.0;
      const curveOffset = Math.sin(state.playerZ * 0.0042) * 2.0;

      // Bright daylight sky
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
      sky.addColorStop(0, env.skyTop);
      sky.addColorStop(0.55, env.skyMid);
      sky.addColorStop(1, env.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizonY + 4);

      // Sun
      const sunX = w * 0.72;
      const sunY = horizonY * 0.42;
      const sGrad = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 90);
      sGrad.addColorStop(0, "#fffdf0");
      sGrad.addColorStop(0.35, env.sunColor + "88");
      sGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 90, 0, Math.PI * 2);
      ctx.fill();

      // Backdrop silhouettes
      if (env.id === "mountain") {
        ctx.fillStyle = "#566e85";
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        for (let i = 0; i <= 8; i++) {
          ctx.lineTo((i / 8) * w, horizonY - (i % 2 === 0 ? 105 : 38));
        }
        ctx.lineTo(w, horizonY);
        ctx.closePath();
        ctx.fill();
      } else if (env.id === "beach") {
        ctx.fillStyle = "#0ea5d0";
        ctx.fillRect(w * 0.52, horizonY - 6, w * 0.48, 22);
      }

      // Ground
      ctx.fillStyle = env.groundColor;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Perspective Road
      const strips = 42;
      for (let i = strips; i >= 1; i--) {
        const z0 = state.playerZ + (i / strips) * 210;
        const z1 = state.playerZ + ((i - 1) / strips) * 210;
        const p0L = this._project(-9.5, z0, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        const p0R = this._project(9.5, z0, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        const p1L = this._project(-9.5, z1, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        const p1R = this._project(9.5, z1, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        if (!p0L || !p1L) continue;
        const band = Math.floor(z0 / 12) % 2 === 0;

        ctx.fillStyle = env.shoulderColor;
        ctx.beginPath();
        ctx.moveTo(p0L.x - 18 * p0L.s, p0L.y);
        ctx.lineTo(p0R.x + 18 * p0R.s, p0R.y);
        ctx.lineTo(p1R.x + 18 * p1R.s, p1R.y);
        ctx.lineTo(p1L.x - 18 * p1L.s, p1L.y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = band ? env.roadColor : (env.surface === "mud" ? "#553820" : env.surface === "river" ? "#3b8eb5" : "#252a32");
        ctx.beginPath();
        ctx.moveTo(p0L.x, p0L.y);
        ctx.lineTo(p0R.x, p0R.y);
        ctx.lineTo(p1R.x, p1R.y);
        ctx.lineTo(p1L.x, p1L.y);
        ctx.closePath();
        ctx.fill();

        if (band && env.surface === "asphalt") {
          ctx.strokeStyle = env.stripeColor;
          ctx.lineWidth = Math.max(1, 3.2 * p1L.s);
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
      });

      // Vehicles
      const vehicles = [];
      state.traffic.forEach((t) => vehicles.push({ z: t.z, x: t.x, color: t.color, isAI: false }));
      state.aiCars.forEach((a) => vehicles.push({ z: a.z, x: a.x, color: a.carDef.color, isAI: true, nitro: a.nitroActive }));
      vehicles.sort((a, b) => b.z - a.z);
      vehicles.forEach((v) => {
        const p = this._project(v.x, v.z, state.playerX, state.playerZ, horizonY, fovScale, curveOffset);
        if (!p || p.relZ > 210) return;
        this._drawRearCar(ctx, p.x, p.y, Math.min(2.2, p.s * 1.1), v.color, v.nitro, false, 0, false);
      });

      // Player car + mud/water splash spray
      const pX = w / 2 + state.playerX * 14;
      const pY = h - 92;
      if (env.splashColor && state.speedRatio > 0.25) {
        ctx.fillStyle = env.splashColor;
        for (let i = 0; i < 12; i++) {
          const sx = pX + (i % 2 === 0 ? -56 : 56) + (Math.random() - 0.5) * 34;
          const sy = pY + 8 - Math.random() * 44;
          ctx.beginPath();
          ctx.arc(sx, sy, 4 + Math.random() * 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      this._drawRearCar(ctx, pX, pY, 1.38, this.carDef.color, state.isNitro, state.isBraking, state.steerVisual, this.carDef.bodyStyle === "suv");
    }

    _drawRearCar(ctx, x, y, s, color, nitro, braking, steer, isSuv) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(steer * 0.08);
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.ellipse(0, 12 * s, 54 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.fillRect(-46 * s, -8 * s, 14 * s, 20 * s);
      ctx.fillRect(32 * s, -8 * s, 14 * s, 20 * s);
      ctx.fillStyle = color;
      if (isSuv) {
        ctx.fillRect(-46 * s, -42 * s, 92 * s, 46 * s);
      } else {
        ctx.beginPath();
        ctx.moveTo(-48 * s, 6 * s);
        ctx.lineTo(-42 * s, -18 * s);
        ctx.lineTo(-26 * s, -36 * s);
        ctx.lineTo(26 * s, -36 * s);
        ctx.lineTo(42 * s, -18 * s);
        ctx.lineTo(48 * s, 6 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#0e223d";
      ctx.fillRect(-26 * s, isSuv ? -36 * s : -32 * s, 52 * s, 12 * s);
      ctx.fillStyle = braking ? "#ff4455" : "#cc1128";
      ctx.fillRect(-38 * s, -12 * s, 22 * s, 6 * s);
      ctx.fillRect(16 * s, -12 * s, 22 * s, 6 * s);
      if (nitro) {
        const f = 0.8 + Math.random() * 0.4;
        [-18, 18].forEach((fx) => {
          const g = ctx.createRadialGradient(fx * s, 10 * s, 2, fx * s, 32 * s * f, 26 * s * f);
          g.addColorStop(0, "#fff");
          g.addColorStop(0.35, "#7ef9ff");
          g.addColorStop(0.7, "#007bff");
          g.addColorStop(1, "rgba(0,110,255,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo((fx - 10) * s, 4 * s);
          ctx.lineTo((fx + 10) * s, 4 * s);
          ctx.lineTo(fx * s, 64 * s * f);
          ctx.closePath();
          ctx.fill();
        });
      }
      ctx.restore();
    }
  }

  window.FallbackEngine = FallbackEngine;
})();
