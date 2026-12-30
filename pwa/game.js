/* Apex Drive Car v2.2.0 — Ultra-Clean Studio UI, Visual Track Cards, Fixed Steering & Landscape Lock */
(function () {
  "use strict";

  const { CAR_COLORS, CARS, ENVIRONMENTS, WHEEL_SLICES, DAILY_REWARDS, Store } = window.GameData;
  const Sound = window.SoundEngine;
  const Ads = window.AdManager;

  const LANE_X = [-5.4, -1.8, 1.8, 5.4];
  const ROAD_HALF = 7.4;

  const App = {
    engine: null,
    screen: "menu",
    paused: false,
    garageIndex: 0,
    wheelAngle: 0,
    wheelSpinning: false,
    lastFrameMs: 0,
    toastTimer: null,
    race: null,
    input: { left: false, right: false, gas: false, brake: false, nitro: false },
    wheelSteer: 0,
    wheelDragging: false,
    wheelStartAngle: 0,
    wheelBaseSteer: 0,
    tiltSteer: 0,
    tiltActive: false,
    tiltListenerBound: false,
    hasSuspendedRace: false,

    init() {
      const canvas = document.getElementById("game-canvas");
      if (window.THREE && window.ThreeEngine) {
        try {
          this.engine = new window.ThreeEngine(canvas);
        } catch (_e) {
          this.engine = new window.FallbackEngine(canvas);
        }
      } else {
        this.engine = new window.FallbackEngine(canvas);
      }

      const selIdx = CARS.findIndex((c) => c.id === Store.state.selectedCarId);
      this.garageIndex = selIdx >= 0 ? selIdx : 0;

      Ads.init();
      this._buildWheelCanvas();
      this._bindUI();
      this._bindControls();
      this._applyControlModeUI();
      this.updateCurrencies();
      this.updateBadges();
      this.setScreen("menu");

      window.addEventListener("resize", () => {
        if (this.engine) this.engine.resize();
      });

      this.lastFrameMs = performance.now();
      requestAnimationFrame((t) => this._loop(t));
    },

    _loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;

      if (this.screen === "race" && this.race && !this.paused && !this.race.ended) {
        this._stepRace(dt);
        this.engine.syncRaceState(this.race, dt);
        this._updateRaceHUD();
      }

      if (this.engine) {
        this.engine.render(dt);
      }

      requestAnimationFrame((t) => this._loop(t));
    },

    _tryLockLandscape() {
      try {
        if (window.screen && window.screen.orientation && typeof window.screen.orientation.lock === "function") {
          window.screen.orientation.lock("landscape").catch(() => {});
        }
      } catch (_e) {
        /* safely ignored when browser denies lock */
      }
    },

    setScreen(name) {
      this.screen = name;
      this.paused = false;

      document.getElementById("screen-menu").classList.toggle("hidden", name !== "menu");
      document.getElementById("screen-garage").classList.toggle("hidden", name !== "garage");
      document.getElementById("screen-race").classList.toggle("hidden", name !== "race");

      if (name === "menu") {
        Sound.stopEngine();
        document.getElementById("speed-lines").classList.remove("active");
        this.engine.setMode("menu", Store.getSelectedCar(), Store.getSelectedEnv());
        this.updateBadges();
      } else if (name === "garage") {
        Sound.stopEngine();
        document.getElementById("speed-lines").classList.remove("active");
        this.engine.setMode("garage", Store.getCarWithPaint(CARS[this.garageIndex].id), Store.getSelectedEnv());
        this.renderGarage();
      } else if (name === "race") {
        this.engine.setMode("race", Store.getSelectedCar(), Store.getSelectedEnv());
        Sound.startEngine();
      }
      this.updateCurrencies();
    },

    updateCurrencies() {
      const stars = Store.state.stars.toLocaleString();
      const coins = Store.state.coins.toLocaleString();
      document.querySelectorAll(".js-stars-val").forEach((el) => (el.textContent = stars));
      document.querySelectorAll(".js-coins-val").forEach((el) => (el.textContent = coins));
    },

    updateBadges() {
      const spinBadge = document.getElementById("badge-spin");
      const dailyBadge = document.getElementById("badge-daily");
      if (spinBadge) spinBadge.classList.toggle("hidden", !Store.canSpinFree());
      if (dailyBadge) dailyBadge.classList.toggle("hidden", !Store.canClaimDaily());
    },

    showToast(msg) {
      const el = document.getElementById("floating-toast");
      if (!el) return;
      el.textContent = msg;
      el.classList.add("show");
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => el.classList.remove("show"), 1250);
    },

    /* ========== PURE WHITE STUDIO GARAGE (ZERO OVERLAYS) ========== */
    renderGarage() {
      const baseCar = CARS[this.garageIndex];
      const unlocked = Store.isUnlocked(baseCar.id);
      const activePaint = Store.getCarColor(baseCar.id);

      const labelEl = document.getElementById("garage-car-label");
      if (labelEl) {
        labelEl.textContent = unlocked ? baseCar.name : `${baseCar.name} · ${baseCar.price}`;
      }

      const swatches = document.getElementById("garage-color-swatches");
      if (swatches) {
        swatches.innerHTML = "";
        CAR_COLORS.forEach((col) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "color-swatch" + (col.id === activePaint.id ? " active" : "");
          b.style.background = col.hex;
          b.title = col.name;
          b.setAttribute("aria-label", col.name);
          b.onclick = () => {
            Sound.playClick();
            Store.setCarColor(baseCar.id, col.id);
            if (this.engine && this.engine.repaintShowroomCar) {
              this.engine.repaintShowroomCar(col);
            }
            this.renderGarage();
          };
          swatches.appendChild(b);
        });
      }

      const playBtn = document.getElementById("btn-garage-play");
      if (playBtn) {
        playBtn.textContent = unlocked ? "PLAY ▶" : `BUY ${baseCar.price}`;
      }
    },

    /* ========== VISUAL IMAGE ROAD / TRACK PREVIEW CARDS ========== */
    _drawTrackThumbnail(canvas, envId) {
      const ctx = canvas.getContext("2d");
      const w = canvas.width;
      const h = canvas.height;
      const hy = h * 0.5;

      // Sky gradient per environment
      const sky = ctx.createLinearGradient(0, 0, 0, hy);
      if (envId === "mountain") {
        sky.addColorStop(0, "#1565c0");
        sky.addColorStop(0.65, "#64b5f6");
        sky.addColorStop(1, "#e3f2fd");
      } else if (envId === "beach") {
        sky.addColorStop(0, "#0288d1");
        sky.addColorStop(0.6, "#4fc3f7");
        sky.addColorStop(1, "#ffe8a3");
      } else if (envId === "mud") {
        sky.addColorStop(0, "#2f7ec2");
        sky.addColorStop(0.7, "#82c0e6");
        sky.addColorStop(1, "#e8f2dc");
      } else {
        sky.addColorStop(0, "#1976d2");
        sky.addColorStop(0.65, "#6ec6ff");
        sky.addColorStop(1, "#e1f7ff");
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, hy + 2);

      // Sun disc
      ctx.fillStyle = envId === "beach" ? "#fff1a8" : "#fffce3";
      ctx.beginPath();
      ctx.arc(envId === "beach" ? w * 0.25 : w * 0.78, h * 0.22, 9, 0, Math.PI * 2);
      ctx.fill();

      // Horizon landscape silhouettes
      if (envId === "mountain") {
        // Distant snowy peaks
        ctx.fillStyle = "#546e87";
        ctx.beginPath();
        ctx.moveTo(0, hy);
        ctx.lineTo(28, 16);
        ctx.lineTo(58, hy);
        ctx.lineTo(92, 12);
        ctx.lineTo(126, hy);
        ctx.lineTo(148, 22);
        ctx.lineTo(w, hy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#f8fbff";
        [[28, 16, 12], [92, 12, 15], [148, 22, 10]].forEach(([px, py, r]) => {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - r, py + r * 0.9);
          ctx.lineTo(px + r, py + r * 0.9);
          ctx.closePath();
          ctx.fill();
        });
        ctx.fillStyle = "#3c7a42";
        ctx.fillRect(0, hy, w, h - hy);
        // Pine dots on sides
        [[18, hy + 6], [34, hy + 10], [128, hy + 8], [144, hy + 5]].forEach(([tx, ty]) => {
          ctx.fillStyle = "#1b5e20";
          ctx.beginPath();
          ctx.moveTo(tx, ty - 18);
          ctx.lineTo(tx - 8, ty);
          ctx.lineTo(tx + 8, ty);
          ctx.closePath();
          ctx.fill();
        });
      } else if (envId === "beach") {
        // Turquoise ocean band on right + sandy shore
        ctx.fillStyle = "#0ea5d0";
        ctx.fillRect(0, hy - 3, w, h - hy + 3);
        ctx.fillStyle = "#ebd09c";
        ctx.beginPath();
        ctx.moveTo(0, hy);
        ctx.lineTo(w * 0.72, hy);
        ctx.lineTo(w * 0.88, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();
        // Palm trees
        [[22, hy + 10, 1], [136, hy + 12, -1]].forEach(([px, py, dir]) => {
          ctx.strokeStyle = "#7c532c";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + dir * 6, py - 14, px + dir * 4, py - 24);
          ctx.stroke();
          ctx.fillStyle = "#2e9e44";
          [-1, 0, 1].forEach((a) => {
            ctx.beginPath();
            ctx.ellipse(px + dir * 4 + a * 8, py - 23 + Math.abs(a) * 2, 9, 3, a * 0.35, 0, Math.PI * 2);
            ctx.fill();
          });
        });
      } else if (envId === "mud") {
        ctx.fillStyle = "#4d7033";
        ctx.fillRect(0, hy, w, h - hy);
        // Forest pine cluster
        for (let i = 0; i < 9; i++) {
          const tx = i * 20 + 6;
          if (tx > 58 && tx < 102) continue;
          ctx.fillStyle = i % 2 === 0 ? "#245420" : "#2f6b27";
          ctx.beginPath();
          ctx.moveTo(tx, hy - 18 - (i % 2) * 5);
          ctx.lineTo(tx - 10, hy + 4);
          ctx.lineTo(tx + 10, hy + 4);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // Lush riverbank hills
        ctx.fillStyle = "#2d7d43";
        ctx.fillRect(0, hy, w, h - hy);
        [[18, hy], [42, hy + 3], [120, hy + 2], [142, hy]].forEach(([tx, ty]) => {
          ctx.fillStyle = "#1b5e2e";
          ctx.beginPath();
          ctx.arc(tx, ty - 6, 12, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Perspective road / trail / river crossing
      const topHalf = envId === "mud" ? 11 : 12;
      const botHalf = envId === "river" ? 56 : 52;
      ctx.beginPath();
      ctx.moveTo(w / 2 - topHalf, hy);
      ctx.lineTo(w / 2 + topHalf, hy);
      ctx.lineTo(w / 2 + botHalf, h);
      ctx.lineTo(w / 2 - botHalf, h);
      ctx.closePath();

      if (envId === "mountain" || envId === "beach") {
        ctx.fillStyle = "#313740";
        ctx.fill();
        // Crisp edge lines
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(w / 2 - topHalf + 1, hy);
        ctx.lineTo(w / 2 - botHalf + 5, h);
        ctx.moveTo(w / 2 + topHalf - 1, hy);
        ctx.lineTo(w / 2 + botHalf - 5, h);
        ctx.stroke();
        // Center dashed highway stripe
        ctx.strokeStyle = envId === "beach" ? "#fffae0" : "#ffffff";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(w / 2, hy + 2);
        ctx.lineTo(w / 2, h);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (envId === "mud") {
        ctx.fillStyle = "#664227";
        ctx.fill();
        // Darker tire ruts & mud splash spots
        ctx.strokeStyle = "#422915";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(w / 2 - 4, hy + 2);
        ctx.lineTo(w / 2 - 22, h);
        ctx.moveTo(w / 2 + 4, hy + 2);
        ctx.lineTo(w / 2 + 22, h);
        ctx.stroke();
        ctx.fillStyle = "#8a5c36";
        [[64, 70], [92, 62], [78, 78]].forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        });
      } else {
        // Rocky shallow water crossing with shimmering cyan ripples
        ctx.fillStyle = "#2986b5";
        ctx.fill();
        ctx.strokeStyle = "rgba(210, 248, 255, 0.78)";
        ctx.lineWidth = 1.6;
        for (let r = 0; r < 6; r++) {
          const ry = hy + 6 + r * 7;
          const span = 8 + r * 6;
          ctx.beginPath();
          ctx.moveTo(w / 2 - span, ry);
          ctx.quadraticCurveTo(w / 2, ry - 2, w / 2 + span, ry);
          ctx.stroke();
        }
        // Bank rocks
        ctx.fillStyle = "#7b8486";
        [[48, hy + 18, 5], [112, hy + 22, 6], [30, h - 8, 7], [130, h - 6, 7]].forEach(([rx, ry, rr]) => {
          ctx.beginPath();
          ctx.arc(rx, ry, rr, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },

    renderTrackCards(containerId) {
      const grid = document.getElementById(containerId);
      if (!grid) return;
      grid.innerHTML = "";
      ENVIRONMENTS.forEach((env) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "track-card" + (env.id === Store.state.selectedEnvId ? " active" : "");
        card.setAttribute("aria-label", env.name);

        const thumb = document.createElement("canvas");
        thumb.className = "track-card-canvas";
        thumb.width = 160;
        thumb.height = 88;
        this._drawTrackThumbnail(thumb, env.id);

        const badge = document.createElement("span");
        badge.className = "track-card-badge";
        badge.textContent = env.badge;

        const label = document.createElement("span");
        label.className = "track-card-label";
        label.textContent = env.shortName;

        card.appendChild(thumb);
        card.appendChild(badge);
        card.appendChild(label);

        card.onclick = () => {
          Sound.playClick();
          Store.state.selectedEnvId = env.id;
          Store.save();
          this._tryLockLandscape();
          const settingsModal = document.getElementById("modal-settings");
          const pauseModal = document.getElementById("modal-pause");
          if (settingsModal) settingsModal.classList.add("hidden");
          if (pauseModal) pauseModal.classList.add("hidden");
          this.startNewRace();
        };

        grid.appendChild(card);
      });
    },

    /* ========== RACE ENGINE ========== */
    startNewRace() {
      const car = Store.getSelectedCar();
      const env = Store.getSelectedEnv();
      const stats = Store.getEffectiveStats(car.id);

      const aiDefs = CARS.filter((c) => c.id !== car.id).slice(0, 3);
      const aiCars = aiDefs.map((def, i) => ({
        carDef: def,
        lane: i === 0 ? 0 : i === 1 ? 2 : 3,
        x: LANE_X[i === 0 ? 0 : i === 1 ? 2 : 3],
        targetX: LANE_X[i === 0 ? 0 : i === 1 ? 2 : 3],
        z: 10 + i * 10,
        vx: 0,
        speedMs: 0,
        baseSpeedMs: 42 + i * 2.8,
        nitroActive: false,
        changeTimer: 2 + i * 1.4
      }));

      const trafficColors = ["#e2e8f0", "#475569", "#b91c1c", "#047857", "#d97706", "#3730a3"];
      const traffic = [];
      for (let i = 0; i < 15; i++) {
        const lane = i % 4;
        traffic.push({
          lane,
          x: LANE_X[lane],
          z: 95 + i * 135 + (i % 3) * 26,
          speedMs: 18 + (i % 4) * 3.2,
          color: trafficColors[i % trafficColors.length],
          isVan: i % 5 === 0,
          passedNear: false
        });
      }

      const coins = [];
      for (let i = 0; i < 42; i++) {
        coins.push({
          x: LANE_X[(i * 3) % 4],
          z: 60 + i * 52,
          collected: false
        });
      }

      const isOffroad = env.surface === "mud" || env.surface === "river";
      const terrainGrip = isOffroad && car.bodyStyle === "suv" ? 1.12 : isOffroad ? 0.94 : 1.0;

      this.race = {
        env,
        car,
        stats,
        raceDistance: env.distanceMeters,
        playerX: -1.8,
        playerZ: 0,
        steerVisual: 0,
        speedMs: 0,
        speedRatio: 0,
        started: false,
        maxSpeedMs: (car.maxSpeedKmh / 3.6) * (0.94 + stats.speed * 0.0018) * terrainGrip,
        accel: (16 + stats.torque * 0.16) * terrainGrip,
        handling: 10.5 + stats.handling * 0.085,
        nitro: 100,
        isNitro: false,
        wasNitro: false,
        isBraking: false,
        health: 100,
        elapsed: 0,
        coinsCollected: 0,
        nearMisses: 0,
        rank: 4,
        shake: 0,
        hitCooldown: 0,
        revivedOnce: false,
        ended: false,
        aiCars,
        traffic,
        coins
      };

      this.hasSuspendedRace = true;
      this.input = { left: false, right: false, gas: false, brake: false, nitro: false };
      this.wheelSteer = 0;
      this.tiltSteer = 0;
      this._updateSteeringWheelVisual();
      this._applyControlModeUI();
      this.setScreen("race");
      this.showToast("HOLD GAS TO LAUNCH!");
    },

    _stepRace(dt) {
      const r = this.race;
      r.hitCooldown = Math.max(0, r.hitCooldown - dt);
      r.shake = Math.max(0, r.shake - dt * 2.5);

      // Compute combined steering input (-1 = LEFT, +1 = RIGHT)
      const arrowSteer = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      const mode = Store.state.controlMode || "arrows";
      let steerDir = arrowSteer;
      if (mode === "wheel") {
        if (!this.wheelDragging && Math.abs(arrowSteer) === 0) {
          this.wheelSteer *= Math.pow(0.0012, dt);
          if (Math.abs(this.wheelSteer) < 0.01) this.wheelSteer = 0;
        }
        steerDir = arrowSteer !== 0 ? arrowSteer : this.wheelSteer;
        this._updateSteeringWheelVisual(steerDir);
      } else if (mode === "tilt") {
        steerDir = arrowSteer !== 0 ? arrowSteer : this.tiltSteer;
      }
      r.steerVisual += (steerDir - r.steerVisual) * Math.min(1, dt * 11);

      const isGas = !!this.input.gas;
      r.isBraking = !!this.input.brake;
      r.isNitro = !!this.input.nitro && r.nitro > 4 && !r.isBraking;

      // Start race clock & AI once player launches with GAS or NITRO
      if (!r.started && (isGas || r.isNitro)) {
        r.started = true;
        this.showToast(`${r.env.shortName.toUpperCase()} • GO!`);
      }
      if (r.started) {
        r.elapsed += dt;
      }

      if (r.isNitro && !r.wasNitro) {
        Sound.playNitroWhoosh();
        Sound.vibrate(45);
      }
      r.wasNitro = r.isNitro;

      r.nitro = r.isNitro ? Math.max(0, r.nitro - dt * 34) : Math.min(100, r.nitro + dt * 11.5);

      // Manual throttle physics: GAS accelerates, release coasts naturally to 0, BRAKE stops fast
      const targetMax = r.maxSpeedMs * (r.isNitro ? 1.32 : 1.0);
      if (r.isBraking) {
        r.speedMs = Math.max(0, r.speedMs - dt * 52);
      } else if (r.isNitro) {
        r.speedMs = Math.min(targetMax, r.speedMs + r.accel * 2.25 * dt);
      } else if (isGas) {
        if (r.speedMs < targetMax) {
          r.speedMs = Math.min(targetMax, r.speedMs + r.accel * dt);
        } else {
          r.speedMs = Math.max(targetMax, r.speedMs - dt * 14);
        }
      } else {
        const drag = 7.5 + r.speedMs * 0.22;
        r.speedMs = Math.max(0, r.speedMs - drag * dt);
      }

      // Scale steering smoothly by speed so a parked car does not slide sideways
      const steerFactor = r.speedMs > 0.5 ? Math.min(1, 0.28 + r.speedMs / 26) : 0;
      r.playerX += steerDir * r.handling * steerFactor * dt;
      if (Math.abs(r.playerX) > ROAD_HALF) {
        r.playerX = Math.sign(r.playerX) * ROAD_HALF;
        r.speedMs *= 0.992;
      }

      r.playerZ += r.speedMs * dt;
      r.speedRatio = r.speedMs / r.maxSpeedMs;

      Sound.updateEngine(r.speedRatio, r.isNitro, r.isBraking, r.env.surface);
      document.getElementById("speed-lines").classList.toggle("active", r.isNitro || r.speedRatio > 1.06);

      r.aiCars.forEach((ai, i) => {
        if (!r.started) {
          ai.speedMs = 0;
          ai.nitroActive = false;
          return;
        }
        ai.changeTimer -= dt;
        if (ai.changeTimer <= 0) {
          ai.lane = (ai.lane + 1 + (i % 2)) % 4;
          ai.targetX = LANE_X[ai.lane];
          ai.changeTimer = 2.6 + Math.random() * 2.4;
        }
        const dx = ai.targetX - ai.x;
        ai.vx = Math.sign(dx) * Math.min(Math.abs(dx) * 3.5, 4.5);
        ai.x += ai.vx * dt;

        const gap = r.playerZ - ai.z;
        ai.nitroActive = gap > 38;
        const desired = ai.baseSpeedMs + (gap > 25 ? 8 : gap < -40 ? -6 : 0);
        ai.speedMs += (desired - ai.speedMs) * dt * 1.4;
        ai.z += ai.speedMs * dt;

        if (r.hitCooldown <= 0 && Math.abs(ai.z - r.playerZ) < 4.2 && Math.abs(ai.x - r.playerX) < 1.95) {
          r.hitCooldown = 0.65;
          r.speedMs = Math.max(8, r.speedMs * 0.78);
          r.shake = 0.65;
          r.playerX += Math.sign(r.playerX - ai.x || 1) * 1.1;
          Sound.playCrash();
          this._triggerFlash();
        }
      });

      r.traffic.forEach((t) => {
        t.z += t.speedMs * dt;
        const dz = Math.abs(t.z - r.playerZ);
        const dx = Math.abs(t.x - r.playerX);

        if (r.hitCooldown <= 0 && dz < 4.1 && dx < 1.9) {
          r.hitCooldown = 0.9;
          r.speedMs = Math.max(14, r.speedMs * 0.48);
          r.health = Math.max(0, r.health - 34);
          r.shake = 1.0;
          Sound.playCrash();
          this._triggerFlash();
          if (r.health <= 0) this._handleCrashOut();
          else this.showToast("CRASH!");
        } else if (!t.passedNear && t.z < r.playerZ - 1.5 && t.z > r.playerZ - 10 && dx < 3.6 && dx >= 1.9) {
          t.passedNear = true;
          r.nearMisses += 1;
          r.coinsCollected += 25;
          r.nitro = Math.min(100, r.nitro + 12);
          Sound.playNearMiss();
          this.showToast("NEAR MISS! +25");
        }
      });

      r.coins.forEach((c) => {
        if (c.collected) return;
        if (Math.abs(c.z - r.playerZ) < 3.2 && Math.abs(c.x - r.playerX) < 1.95) {
          c.collected = true;
          r.coinsCollected += 10;
          Sound.playCoin();
          this.showToast("+10 COIN");
        }
      });

      let ahead = 0;
      r.aiCars.forEach((ai) => { if (ai.z > r.playerZ) ahead += 1; });
      r.rank = 1 + ahead;

      if (r.playerZ >= r.raceDistance) this._finishRace();
    },

    _triggerFlash() {
      const f = document.getElementById("crash-flash");
      f.classList.add("active");
      setTimeout(() => f.classList.remove("active"), 180);
    },

    _handleCrashOut() {
      this.race.ended = true;
      Sound.stopEngine();
      document.getElementById("speed-lines").classList.remove("active");
      document.getElementById("btn-crash-revive").style.display = this.race.revivedOnce ? "none" : "inline-flex";
      document.getElementById("modal-crash").classList.remove("hidden");
    },

    _finishRace() {
      const r = this.race;
      r.ended = true;
      this.hasSuspendedRace = false;
      Sound.stopEngine();
      Sound.playVictory();
      document.getElementById("speed-lines").classList.remove("active");

      const rankBonus = [250, 150, 80, 40][r.rank - 1] || 40;
      const totalCoins = r.coinsCollected + rankBonus;
      const starsEarned = [5, 3, 2, 1][r.rank - 1] || 1;

      Store.addCoins(totalCoins);
      Store.addStars(starsEarned);
      Store.state.racesCompleted += 1;
      const prev = Store.state.bestTimes[r.env.id];
      if (!prev || r.elapsed < prev) Store.state.bestTimes[r.env.id] = r.elapsed;
      Store.save();
      this.updateCurrencies();

      document.getElementById("finish-rank-title").textContent = r.rank === 1 ? "VICTORY! 1ST PLACE" : `FINISHED ${r.rank}/4`;
      document.getElementById("finish-time").textContent = this._fmtTime(r.elapsed);
      document.getElementById("finish-coins").textContent = `+${totalCoins}`;
      document.getElementById("finish-nearmiss").textContent = r.nearMisses;
      document.getElementById("finish-stars").textContent = `+${starsEarned} ★`;

      const show = () => document.getElementById("modal-finish").classList.remove("hidden");
      if (Ads.shouldShowInterstitial(Store.state.racesCompleted)) Ads.showInterstitial(show);
      else show();
    },

    _updateRaceHUD() {
      const r = this.race;
      document.getElementById("hud-speed").textContent = Math.round(r.speedMs * 3.6);
      document.getElementById("hud-rank").textContent = `${r.rank}/4`;
      document.getElementById("hud-coins").textContent = `🪙 ${r.coinsCollected}`;
      document.getElementById("nitro-meter-fill").style.width = `${Math.round(r.nitro)}%`;
      this._drawMiniMap();
    },

    _drawMiniMap() {
      const c = document.getElementById("minimap-canvas");
      if (!c || !this.race) return;
      const ctx = c.getContext("2d");
      const w = c.width;
      const h = c.height;
      const r = this.race;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(8,16,30,0.85)";
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(w / 2, h - 8);
      ctx.quadraticCurveTo(w / 2 + 12, h / 2, w / 2 - 4, 8);
      ctx.stroke();

      ctx.fillStyle = "#ff6a00";
      ctx.fillRect(w / 2 - 10, 6, 20, 4);

      r.aiCars.forEach((ai) => {
        const pct = Math.min(1, Math.max(0, ai.z / r.raceDistance));
        const y = h - 10 - pct * (h - 20);
        const x = w / 2 + Math.sin(pct * Math.PI) * 6 + ai.x * 1.1;
        ctx.fillStyle = "#ff3b5c";
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      });

      const pp = Math.min(1, Math.max(0, r.playerZ / r.raceDistance));
      const py = h - 10 - pp * (h - 20);
      const px = w / 2 + Math.sin(pp * Math.PI) * 6 + r.playerX * 1.1;
      ctx.fillStyle = "#00e5ff";
      ctx.beginPath();
      ctx.arc(px, py, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    },

    _fmtTime(sec) {
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      const ms = Math.floor((sec % 1) * 100);
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(ms).padStart(2, "0")}`;
    },

    /* ========== SPIN WHEEL ========== */
    _buildWheelCanvas() {
      const c = document.getElementById("wheel-canvas");
      if (!c) return;
      const ctx = c.getContext("2d");
      const cx = c.width / 2;
      const cy = c.height / 2;
      const r = cx - 4;
      const sliceRad = (Math.PI * 2) / WHEEL_SLICES.length;
      ctx.clearRect(0, 0, c.width, c.height);
      WHEEL_SLICES.forEach((s, i) => {
        const a0 = i * sliceRad - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, a0, a0 + sliceRad);
        ctx.closePath();
        ctx.fillStyle = s.color;
        ctx.fill();
        ctx.strokeStyle = "#ffd000";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a0 + sliceRad / 2);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 20px sans-serif";
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(s.label, r - 16, 0);
        ctx.restore();
      });
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd000";
      ctx.fill();
    },

    triggerSpin(isBonus) {
      if (this.wheelSpinning || (!isBonus && !Store.canSpinFree())) return;
      this.wheelSpinning = true;
      const winIdx = Math.floor(Math.random() * WHEEL_SLICES.length);
      const sliceDeg = 360 / WHEEL_SLICES.length;
      const targetMod = 360 - (winIdx * sliceDeg + sliceDeg / 2);
      this.wheelAngle += 1440 + ((targetMod - (this.wheelAngle % 360) + 360) % 360);
      document.getElementById("wheel-canvas").style.transform = `rotate(${this.wheelAngle}deg)`;
      document.getElementById("wheel-result-text").textContent = "Spinning...";

      let ticks = 0;
      const ti = setInterval(() => {
        Sound.playTick();
        if (++ticks >= 12) clearInterval(ti);
      }, 240);

      setTimeout(() => {
        this.wheelSpinning = false;
        const prize = WHEEL_SLICES[winIdx];
        Store.addCoins(prize.coins);
        if (!isBonus) Store.markSpun();
        this.updateCurrencies();
        this.updateBadges();
        Sound.playVictory();
        document.getElementById("wheel-result-text").textContent = `WON +${prize.coins} COINS!`;
        this._syncSpinButtons();
      }, 3850);
    },

    _syncSpinButtons() {
      const canFree = Store.canSpinFree();
      document.getElementById("btn-spin-free").style.display = canFree ? "inline-flex" : "none";
      document.getElementById("btn-spin-ad").style.display = canFree ? "none" : "inline-flex";
    },

    openDailyModal() {
      const grid = document.getElementById("daily-grid");
      grid.innerHTML = "";
      const streak = Store.state.dailyStreak % DAILY_REWARDS.length;
      const canClaim = Store.canClaimDaily();
      DAILY_REWARDS.forEach((d, idx) => {
        const div = document.createElement("div");
        const isClaimed = idx < streak || (idx === streak && !canClaim);
        div.className = "daily-tile" + (idx === streak && canClaim ? " today" : "") + (isClaimed ? " claimed" : "");
        div.innerHTML = `<div>DAY ${d.day}</div><div style="color:#ffd000;">+${d.coins}</div><div style="color:#00d9ff;font-size:0.62rem;">+${d.stars}★</div>`;
        grid.appendChild(div);
      });
      const btn = document.getElementById("btn-claim-daily");
      btn.disabled = !canClaim;
      btn.textContent = canClaim ? "CLAIM GIFT" : "CLAIMED TODAY";
      document.getElementById("modal-daily").classList.remove("hidden");
    },

    _syncToggles() {
      document.querySelectorAll(".js-toggle-sound").forEach((b) => {
        b.textContent = Store.state.soundEnabled ? "ON" : "OFF";
        b.className = "toggle-btn js-toggle-sound " + (Store.state.soundEnabled ? "on" : "off");
      });
      document.querySelectorAll(".js-toggle-vibe").forEach((b) => {
        b.textContent = Store.state.vibrationEnabled ? "ON" : "OFF";
        b.className = "toggle-btn js-toggle-vibe " + (Store.state.vibrationEnabled ? "on" : "off");
      });
      this._applyControlModeUI();
    },

    _applyControlModeUI() {
      const mode = Store.state.controlMode || "arrows";
      document.querySelectorAll(".js-ctrl-mode").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-mode") === mode);
      });
      const arrowsWrap = document.getElementById("ctrl-arrows-wrap");
      const wheelWrap = document.getElementById("ctrl-wheel-wrap");
      const tiltWrap = document.getElementById("ctrl-tilt-wrap");
      if (arrowsWrap) arrowsWrap.classList.toggle("hidden", mode !== "arrows");
      if (wheelWrap) wheelWrap.classList.toggle("hidden", mode !== "wheel");
      if (tiltWrap) tiltWrap.classList.toggle("hidden", mode !== "tilt");
    },

    _enableTiltMode() {
      if (typeof window.DeviceOrientationEvent === "undefined") {
        Store.state.controlMode = "arrows";
        Store.save();
        this._applyControlModeUI();
        this.showToast("TILT NOT SUPPORTED — USING ARROWS");
        return;
      }

      const attachListener = () => {
        this.tiltActive = true;
        if (!this.tiltListenerBound) {
          this.tiltListenerBound = true;
          window.addEventListener("deviceorientation", (e) => {
            if (Store.state.controlMode !== "tilt" || !this.tiltActive) return;
            const isLandscape = window.innerWidth >= window.innerHeight;
            let raw = 0;
            if (isLandscape) {
              const angle = (window.screen && window.screen.orientation && window.screen.orientation.angle) || 0;
              raw = e.beta != null ? (angle === 270 ? -e.beta : e.beta) : 0;
            } else {
              raw = e.gamma != null ? e.gamma : 0;
            }
            const dead = Math.abs(raw) < 3.5 ? 0 : raw;
            this.tiltSteer = Math.max(-1, Math.min(1, dead / 24));
            const label = document.getElementById("tilt-status-text");
            if (label) {
              label.textContent = Math.abs(this.tiltSteer) < 0.1
                ? "LEVEL"
                : this.tiltSteer < 0 ? "◀ TILT LEFT" : "TILT RIGHT ▶";
            }
          });
        }
        this.showToast("TILT STEERING ACTIVE");
      };

      if (typeof window.DeviceOrientationEvent.requestPermission === "function") {
        window.DeviceOrientationEvent.requestPermission()
          .then((res) => {
            if (res === "granted") {
              attachListener();
            } else {
              Store.state.controlMode = "arrows";
              Store.save();
              this._applyControlModeUI();
              this.showToast("TILT DENIED — USING ARROWS");
            }
          })
          .catch(() => {
            Store.state.controlMode = "arrows";
            Store.save();
            this._applyControlModeUI();
            this.showToast("TILT UNAVAILABLE — USING ARROWS");
          });
      } else {
        attachListener();
      }
    },

    _setControlMode(mode) {
      if (!["arrows", "wheel", "tilt"].includes(mode)) return;
      Store.state.controlMode = mode;
      Store.save();
      this.wheelSteer = 0;
      this.tiltSteer = 0;
      this._updateSteeringWheelVisual(0);
      this._applyControlModeUI();
      if (mode === "tilt") {
        this._enableTiltMode();
      }
    },

    _updateSteeringWheelVisual(val) {
      const wheel = document.getElementById("ctrl-wheel");
      if (!wheel) return;
      const steer = typeof val === "number" ? val : this.wheelSteer;
      wheel.style.transform = `rotate(${Math.round(steer * 90)}deg)`;
      wheel.setAttribute("aria-valuenow", String(Math.round(steer * 100)));
    },

    _bindUI() {
      const open = (id) => document.getElementById(id).classList.remove("hidden");
      const close = (id) => document.getElementById(id).classList.add("hidden");

      const bypassBtn = document.getElementById("btn-rotate-bypass");
      if (bypassBtn) {
        bypassBtn.onclick = () => {
          document.body.classList.add("portrait-bypass");
          if (this.engine) this.engine.resize();
        };
      }

      document.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => {
          Sound.playClick();
          close(btn.getAttribute("data-close-modal"));
        });
      });

      document.querySelectorAll(".js-toggle-sound").forEach((b) => {
        b.addEventListener("click", () => {
          Store.state.soundEnabled = !Store.state.soundEnabled;
          Store.save();
          Sound.syncMute();
          this._syncToggles();
          if (Store.state.soundEnabled) Sound.playClick();
        });
      });
      document.querySelectorAll(".js-toggle-vibe").forEach((b) => {
        b.addEventListener("click", () => {
          Store.state.vibrationEnabled = !Store.state.vibrationEnabled;
          Store.save();
          this._syncToggles();
          if (Store.state.vibrationEnabled) Sound.vibrate(40);
        });
      });
      document.querySelectorAll(".js-ctrl-mode").forEach((b) => {
        b.addEventListener("click", () => {
          Sound.playClick();
          this._setControlMode(b.getAttribute("data-mode"));
        });
      });

      // Ultra-Clean Main Menu (ONLY 2 buttons)
      document.getElementById("btn-menu-play").onclick = () => {
        Sound.playClick();
        this._tryLockLandscape();
        this.startNewRace();
      };
      document.getElementById("btn-open-settings").onclick = () => {
        Sound.playClick();
        this._syncToggles();
        this.updateBadges();
        this.renderTrackCards("settings-track-grid");
        open("modal-settings");
      };

      // Settings overlay actions (Garage, Rewards, Utilities)
      document.getElementById("btn-settings-garage").onclick = () => {
        Sound.playClick();
        close("modal-settings");
        this.setScreen("garage");
      };
      document.getElementById("btn-open-spin").onclick = () => {
        Sound.playClick();
        close("modal-settings");
        document.getElementById("wheel-result-text").textContent = Store.canSpinFree() ? "Ready for your free spin!" : "Watch an ad to spin again!";
        this._syncSpinButtons();
        open("modal-spin");
      };
      document.getElementById("btn-open-daily").onclick = () => {
        Sound.playClick();
        close("modal-settings");
        this.openDailyModal();
      };
      document.getElementById("btn-watch-coins").onclick = () => {
        Sound.playClick();
        close("modal-settings");
        Ads.showRewarded("coins", () => {
          Store.addCoins(200);
          this.updateCurrencies();
          Sound.playCoin();
          this.showToast("+200 COINS!");
        });
      };
      document.getElementById("btn-rate-us").onclick = () => {
        Sound.playClick();
        close("modal-settings");
        open("modal-rate");
      };
      document.getElementById("btn-privacy").onclick = () => {
        Sound.playClick();
        close("modal-settings");
        open("modal-privacy");
      };
      document.getElementById("btn-more-games").onclick = () => {
        Sound.playClick();
        close("modal-settings");
        open("modal-more");
      };

      // Pure White Studio Garage
      document.getElementById("btn-garage-back").onclick = () => {
        Sound.playClick();
        this.setScreen("menu");
      };
      document.getElementById("btn-car-prev").onclick = () => {
        Sound.playClick();
        this.garageIndex = (this.garageIndex - 1 + CARS.length) % CARS.length;
        const c = Store.getCarWithPaint(CARS[this.garageIndex].id);
        if (Store.isUnlocked(c.id)) { Store.state.selectedCarId = c.id; Store.save(); }
        this.engine.setShowroomCar(c);
        this.renderGarage();
      };
      document.getElementById("btn-car-next").onclick = () => {
        Sound.playClick();
        this.garageIndex = (this.garageIndex + 1) % CARS.length;
        const c = Store.getCarWithPaint(CARS[this.garageIndex].id);
        if (Store.isUnlocked(c.id)) { Store.state.selectedCarId = c.id; Store.save(); }
        this.engine.setShowroomCar(c);
        this.renderGarage();
      };
      document.getElementById("btn-garage-play").onclick = () => {
        const c = CARS[this.garageIndex];
        Sound.playClick();
        if (!Store.isUnlocked(c.id)) {
          if (Store.unlockCar(c.id)) {
            Sound.playUpgrade();
            this.updateCurrencies();
            this.renderGarage();
            this.showToast(`UNLOCKED ${c.name}!`);
          } else {
            this.showToast("NEED MORE COINS");
          }
          return;
        }
        this._tryLockLandscape();
        Store.state.selectedCarId = c.id;
        Store.save();
        this.startNewRace();
      };

      // Unified In-Race Pause / Visual Track Select / Controls / Settings Overlay
      document.getElementById("btn-race-pause").onclick = () => {
        Sound.playClick();
        this.paused = true;
        Sound.updateEngine(0, false, false, "asphalt");
        this._syncToggles();
        this.renderTrackCards("pause-track-grid");
        open("modal-pause");
      };
      document.getElementById("btn-pause-resume").onclick = () => { Sound.playClick(); this.paused = false; close("modal-pause"); };
      document.getElementById("btn-pause-restart").onclick = () => { Sound.playClick(); close("modal-pause"); this.startNewRace(); };
      document.getElementById("btn-pause-garage").onclick = () => { Sound.playClick(); close("modal-pause"); this.setScreen("garage"); };
      document.getElementById("btn-pause-menu").onclick = () => { Sound.playClick(); close("modal-pause"); this.setScreen("menu"); };

      // Crash / Finish / Spin / Daily / Rate
      document.getElementById("btn-spin-free").onclick = () => this.triggerSpin(false);
      document.getElementById("btn-spin-ad").onclick = () => { Sound.playClick(); Ads.showRewarded("spin", () => this.triggerSpin(true)); };
      document.getElementById("btn-claim-daily").onclick = () => {
        const reward = Store.claimDaily();
        if (reward) { Sound.playVictory(); this.updateCurrencies(); this.updateBadges(); this.openDailyModal(); this.showToast(`+${reward.coins} COINS`); }
      };
      document.getElementById("btn-rate-submit").onclick = () => {
        if (!Store.state.ratedApp) { Store.state.ratedApp = true; Store.addStars(5); this.updateCurrencies(); }
        Sound.playVictory();
        close("modal-rate");
        this.showToast("THANKS! +5 STARS");
      };
      document.getElementById("btn-crash-revive").onclick = () => {
        Sound.playClick();
        close("modal-crash");
        Ads.showRewarded("revive", () => {
          if (!this.race) return;
          this.race.revivedOnce = true;
          this.race.ended = false;
          this.race.health = 100;
          this.race.nitro = 100;
          this.race.hitCooldown = 2.0;
          this.race.speedMs = Math.max(28, this.race.maxSpeedMs * 0.72);
          Sound.startEngine();
          this.showToast("REVIVED!");
        }, () => open("modal-crash"));
      };
      document.getElementById("btn-crash-restart").onclick = () => { Sound.playClick(); close("modal-crash"); this.startNewRace(); };
      document.getElementById("btn-crash-menu").onclick = () => { Sound.playClick(); close("modal-crash"); this.setScreen("menu"); };
      document.getElementById("btn-finish-again").onclick = () => { Sound.playClick(); close("modal-finish"); this.startNewRace(); };
      document.getElementById("btn-finish-garage").onclick = () => { Sound.playClick(); close("modal-finish"); this.setScreen("garage"); };
      document.getElementById("btn-finish-menu").onclick = () => { Sound.playClick(); close("modal-finish"); this.setScreen("menu"); };
    },

    _bindControls() {
      const bindHold = (id, key) => {
        const el = document.getElementById(id);
        if (!el) return;
        const down = (e) => {
          e.preventDefault();
          this.input[key] = true;
          el.classList.add("pressed");
          Sound.ensureContext();
        };
        const up = (e) => {
          e.preventDefault();
          this.input[key] = false;
          el.classList.remove("pressed");
        };
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
        el.addEventListener("pointerleave", up);
      };
      bindHold("ctrl-left", "left");
      bindHold("ctrl-right", "right");
      bindHold("ctrl-gas", "gas");
      bindHold("ctrl-brake", "brake");
      bindHold("ctrl-nitro", "nitro");

      // Interactive 3D Steering Wheel pointer rotation
      const wheel = document.getElementById("ctrl-wheel");
      if (wheel) {
        const getAngle = (e) => {
          const rect = wheel.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          return Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
        };
        wheel.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          wheel.setPointerCapture && wheel.setPointerCapture(e.pointerId);
          this.wheelDragging = true;
          this.wheelStartAngle = getAngle(e);
          this.wheelBaseSteer = this.wheelSteer;
          Sound.ensureContext();
        });
        wheel.addEventListener("pointermove", (e) => {
          if (!this.wheelDragging) return;
          e.preventDefault();
          let delta = getAngle(e) - this.wheelStartAngle;
          if (delta > 180) delta -= 360;
          if (delta < -180) delta += 360;
          this.wheelSteer = Math.max(-1, Math.min(1, this.wheelBaseSteer + delta / 82));
          this._updateSteeringWheelVisual(this.wheelSteer);
        });
        const releaseWheel = () => {
          this.wheelDragging = false;
        };
        wheel.addEventListener("pointerup", releaseWheel);
        wheel.addEventListener("pointercancel", releaseWheel);
      }

      // Keyboard controls: Up/W Gas, Down/S Brake, Left/Right or A/D Steer, Space/Shift/N Nitro
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "race") return;
        Sound.ensureContext();
        if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          this.input.gas = true;
          const g = document.getElementById("ctrl-gas");
          if (g) g.classList.add("pressed");
        }
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.input.left = true;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.input.right = true;
        if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          this.input.brake = true;
          const b = document.getElementById("ctrl-brake");
          if (b) b.classList.add("pressed");
        }
        if (e.key === " " || e.key === "Shift" || e.key === "n" || e.key === "N") this.input.nitro = true;
      });
      window.addEventListener("keyup", (e) => {
        if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          this.input.gas = false;
          const g = document.getElementById("ctrl-gas");
          if (g) g.classList.remove("pressed");
        }
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.input.left = false;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.input.right = false;
        if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          this.input.brake = false;
          const b = document.getElementById("ctrl-brake");
          if (b) b.classList.remove("pressed");
        }
        if (e.key === " " || e.key === "Shift" || e.key === "n" || e.key === "N") this.input.nitro = false;
      });
    },

    handleBackButton() {
      const openModal = document.querySelector(".modal-backdrop:not(.hidden)");
      if (openModal) {
        if (openModal.id === "modal-ad-preview") return true;
        openModal.classList.add("hidden");
        if (this.screen === "race" && openModal.id === "modal-pause") this.paused = false;
        return true;
      }
      if (this.screen === "race") {
        this.paused = true;
        Sound.updateEngine(0, false, false, "asphalt");
        this._syncToggles();
        this.renderTrackCards("pause-track-grid");
        document.getElementById("modal-pause").classList.remove("hidden");
        return true;
      }
      if (this.screen === "garage") {
        this.setScreen("menu");
        return true;
      }
      return false;
    }
  };

  window.ApexDriveApp = App;
  window.EpicDriveApp = App;
  document.addEventListener("DOMContentLoaded", () => App.init());
})();
