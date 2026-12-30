/* Epic Drive Car — Main Controller, Physics, Mini-Map, Wheel & Modals */
(function () {
  "use strict";

  const { CARS, ENVIRONMENTS, WHEEL_SLICES, DAILY_REWARDS, Store } = window.GameData;
  const Sound = window.SoundEngine;
  const Ads = window.AdManager;

  const LANE_X = [-5.4, -1.8, 1.8, 5.4];
  const ROAD_HALF = 7.1;

  const App = {
    engine: null,
    screen: "menu", // "menu" | "garage" | "race"
    paused: false,
    garageIndex: 0,
    wheelAngle: 0,
    wheelSpinning: false,
    lastFrameMs: 0,
    toastTimer: null,
    race: null,
    input: { left: false, right: false, brake: false, nitro: false },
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
        const resumeBtn = document.getElementById("btn-resume-race");
        if (resumeBtn) resumeBtn.style.opacity = this.hasSuspendedRace ? "1" : "0.6";
      } else if (name === "garage") {
        Sound.stopEngine();
        document.getElementById("speed-lines").classList.remove("active");
        this.engine.setMode("garage", CARS[this.garageIndex], Store.getSelectedEnv());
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
      this.toastTimer = setTimeout(() => el.classList.remove("show"), 1300);
    },

    /* ========== GARAGE ========== */
    renderGarage() {
      const car = CARS[this.garageIndex];
      const stats = Store.getEffectiveStats(car.id);
      const unlocked = Store.isUnlocked(car.id);
      const cost = Store.getUpgradeCost(car.id);

      document.getElementById("spec-car-brand").textContent = car.brand;
      document.getElementById("spec-car-name").textContent = car.name;

      ["speed", "handling", "grip", "torque"].forEach((key) => {
        document.getElementById(`stat-val-${key}`).textContent = stats[key];
        document.getElementById(`stat-bar-${key}`).style.width = `${stats[key]}%`;
      });

      const upBtn = document.getElementById("btn-upgrade-car");
      if (unlocked) {
        const up = Store.getCarUpgrades(car.id);
        const maxed = up.speed >= 5 && up.handling >= 5 && up.grip >= 5 && up.torque >= 5;
        upBtn.textContent = maxed ? "MAXED OUT" : `UPGRADE • ${cost} COINS`;
        upBtn.disabled = maxed || Store.state.coins < cost;
      } else {
        upBtn.textContent = `UNLOCK • ${car.price} COINS`;
        upBtn.disabled = Store.state.coins < car.price;
      }

      // Render environment pills
      const envBar = document.getElementById("garage-env-bar");
      envBar.innerHTML = "";
      ENVIRONMENTS.forEach((env) => {
        const btn = document.createElement("button");
        btn.className = "env-pill" + (env.id === Store.state.selectedEnvId ? " active" : "");
        btn.style.background = env.previewGradient;
        btn.textContent = env.name;
        btn.onclick = () => {
          Sound.playClick();
          Store.state.selectedEnvId = env.id;
          Store.save();
          this.renderGarage();
        };
        envBar.appendChild(btn);
      });

      // Render horizontal car selector strip
      const strip = document.getElementById("car-selector-strip");
      strip.innerHTML = "";
      CARS.forEach((c, idx) => {
        const isUnl = Store.isUnlocked(c.id);
        const card = document.createElement("button");
        card.className = "car-card" + (idx === this.garageIndex ? " active" : "");
        card.innerHTML = `
          <div class="car-swatch" style="background: linear-gradient(120deg, ${c.color} 55%, ${c.secondaryColor} 100%)"></div>
          <div class="car-card-name">${c.name}</div>
          <div class="car-card-status ${isUnl ? "" : "locked"}">${isUnl ? (c.id === Store.state.selectedCarId ? "EQUIPPED" : "OWNED") : "🔒 " + c.price}</div>
        `;
        card.onclick = () => {
          Sound.playClick();
          this.garageIndex = idx;
          if (isUnl) {
            Store.state.selectedCarId = c.id;
            Store.save();
          }
          this.engine.setShowroomCar(c);
          this.renderGarage();
        };
        strip.appendChild(card);
      });

      const nextBtn = document.getElementById("btn-garage-play");
      if (unlocked) {
        nextBtn.textContent = "PLAY ▶";
      } else {
        nextBtn.textContent = `BUY ${car.price}`;
      }
    },

    /* ========== RACE INITIALIZATION & LOOP ========== */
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
        z: 18 + i * 16,
        vx: 0,
        speedMs: 38 + i * 3.5,
        baseSpeedMs: 42 + i * 2.8 + (env.id === "sunset" ? 3 : 0),
        nitroActive: false,
        changeTimer: 2 + i * 1.4
      }));

      const trafficColors = ["#d6e0f0", "#455a75", "#b83b3b", "#2a8c6c", "#e6b800", "#6a4c93"];
      const traffic = [];
      for (let i = 0; i < 16; i++) {
        const lane = i % 4;
        traffic.push({
          lane,
          x: LANE_X[lane],
          z: 95 + i * 130 + (i % 3) * 28,
          speedMs: 18 + (i % 4) * 3.2,
          color: trafficColors[i % trafficColors.length],
          isVan: i % 5 === 0,
          passedNear: false
        });
      }

      const coins = [];
      for (let i = 0; i < 42; i++) {
        const lane = (i * 3) % 4;
        coins.push({
          x: LANE_X[lane],
          z: 60 + i * 52,
          collected: false
        });
      }

      this.race = {
        env,
        car,
        stats,
        raceDistance: env.distanceMeters,
        playerX: -1.8,
        playerZ: 0,
        steerVisual: 0,
        speedMs: 16,
        maxSpeedMs: (car.maxSpeedKmh / 3.6) * (0.94 + stats.speed * 0.0018),
        accel: 16 + stats.torque * 0.16,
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
      this.input = { left: false, right: false, brake: false, nitro: false };
      this.setScreen("race");
      this.showToast("GO! 🏁");
    },

    _stepRace(dt) {
      const r = this.race;
      r.elapsed += dt;
      r.hitCooldown = Math.max(0, r.hitCooldown - dt);
      r.shake = Math.max(0, r.shake - dt * 2.5);

      // Controls
      const steerDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      r.steerVisual += (steerDir - r.steerVisual) * Math.min(1, dt * 11);

      r.isBraking = !!this.input.brake;
      const canNitro = this.input.nitro && r.nitro > 4 && !r.isBraking;
      r.isNitro = canNitro;

      if (r.isNitro && !r.wasNitro) {
        Sound.playNitroWhoosh();
        Sound.vibrate(45);
      }
      r.wasNitro = r.isNitro;

      if (r.isNitro) {
        r.nitro = Math.max(0, r.nitro - dt * 34);
      } else {
        r.nitro = Math.min(100, r.nitro + dt * 11.5);
      }

      // Speed physics
      const targetMax = r.maxSpeedMs * (r.isNitro ? 1.32 : 1.0);
      if (r.isBraking) {
        r.speedMs = Math.max(12, r.speedMs - dt * 44);
      } else {
        const push = r.isNitro ? r.accel * 2.3 : r.accel;
        if (r.speedMs < targetMax) {
          r.speedMs = Math.min(targetMax, r.speedMs + push * dt);
        } else {
          r.speedMs = Math.max(targetMax, r.speedMs - dt * 18);
        }
      }

      // Steering
      r.playerX += steerDir * r.handling * dt;
      if (Math.abs(r.playerX) > ROAD_HALF) {
        r.playerX = Math.sign(r.playerX) * ROAD_HALF;
        r.speedMs *= 0.992;
      }

      r.playerZ += r.speedMs * dt;
      r.speedRatio = r.speedMs / r.maxSpeedMs;

      // Update dynamic Web Audio engine
      Sound.updateEngine(r.speedRatio, r.isNitro, r.isBraking);

      // Nitro speed lines
      document.getElementById("speed-lines").classList.toggle("active", r.isNitro || r.speedRatio > 1.06);

      // AI Opponents
      r.aiCars.forEach((ai, i) => {
        ai.changeTimer -= dt;
        if (ai.changeTimer <= 0) {
          ai.lane = (ai.lane + 1 + (i % 2)) % 4;
          ai.targetX = LANE_X[ai.lane];
          ai.changeTimer = 2.6 + Math.random() * 2.4;
        }
        const dx = ai.targetX - ai.x;
        ai.vx = Math.sign(dx) * Math.min(Math.abs(dx) * 3.5, 4.5);
        ai.x += ai.vx * dt;

        // Subtle rubberbanding so race stays exciting
        const gap = r.playerZ - ai.z;
        ai.nitroActive = gap > 38;
        const desired = ai.baseSpeedMs + (gap > 25 ? 8 : gap < -40 ? -6 : 0);
        ai.speedMs += (desired - ai.speedMs) * dt * 1.4;
        ai.z += ai.speedMs * dt;

        // Slight side bump collision
        if (r.hitCooldown <= 0 && Math.abs(ai.z - r.playerZ) < 4.2 && Math.abs(ai.x - r.playerX) < 1.95) {
          r.hitCooldown = 0.65;
          r.speedMs = Math.max(18, r.speedMs * 0.78);
          r.shake = 0.65;
          r.playerX += Math.sign(r.playerX - ai.x || 1) * 1.1;
          Sound.playCrash();
          this._triggerFlash();
        }
      });

      // Traffic + Near-Miss Coin Bonuses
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
          if (r.health <= 0) {
            this._handleCrashOut();
          } else {
            this.showToast("CRASH! -34%");
          }
        } else if (!t.passedNear && t.z < r.playerZ - 1.5 && t.z > r.playerZ - 10 && dx < 3.6 && dx >= 1.9) {
          t.passedNear = true;
          r.nearMisses += 1;
          r.coinsCollected += 25;
          r.nitro = Math.min(100, r.nitro + 12);
          Sound.playNearMiss();
          this.showToast("NEAR MISS! +25");
        }
      });

      // Coins pickup
      r.coins.forEach((c) => {
        if (c.collected) return;
        if (Math.abs(c.z - r.playerZ) < 3.2 && Math.abs(c.x - r.playerX) < 1.95) {
          c.collected = true;
          r.coinsCollected += 10;
          Sound.playCoin();
          this.showToast("+10 COIN");
        }
      });

      // Compute Rank (1/4)
      let ahead = 0;
      r.aiCars.forEach((ai) => {
        if (ai.z > r.playerZ) ahead += 1;
      });
      r.rank = 1 + ahead;

      // Finish line check
      if (r.playerZ >= r.raceDistance) {
        this._finishRace();
      }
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
      const reviveBtn = document.getElementById("btn-crash-revive");
      reviveBtn.style.display = this.race.revivedOnce ? "none" : "inline-flex";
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
      const prevBest = Store.state.bestTimes[r.env.id];
      if (!prevBest || r.elapsed < prevBest) {
        Store.state.bestTimes[r.env.id] = r.elapsed;
      }
      Store.save();
      this.updateCurrencies();

      document.getElementById("finish-rank-title").textContent = r.rank === 1 ? "VICTORY! 1ST PLACE" : `FINISHED ${r.rank}/4`;
      document.getElementById("finish-time").textContent = this._fmtTime(r.elapsed);
      document.getElementById("finish-coins").textContent = `+${totalCoins}`;
      document.getElementById("finish-nearmiss").textContent = r.nearMisses;
      document.getElementById("finish-stars").textContent = `+${starsEarned} ★`;

      const showModal = () => {
        document.getElementById("modal-finish").classList.remove("hidden");
      };

      // Balanced Interstitial Ad: strictly every 5 completed races, never mid-race
      if (Ads.shouldShowInterstitial(Store.state.racesCompleted)) {
        Ads.showInterstitial(showModal);
      } else {
        showModal();
      }
    },

    _updateRaceHUD() {
      const r = this.race;
      const kmh = Math.round(r.speedMs * 3.6);
      document.getElementById("hud-speed").textContent = kmh;
      document.getElementById("hud-timer").textContent = this._fmtTime(r.elapsed);
      document.getElementById("hud-rank").textContent = `${r.rank}/4`;
      document.getElementById("hud-coins").textContent = `🪙 ${r.coinsCollected}`;
      document.getElementById("nitro-meter-fill").style.width = `${Math.round(r.nitro)}%`;
      document.getElementById("health-bar-fill").style.width = `${Math.round(r.health)}%`;
      document.getElementById("race-progress-fill").style.width = `${Math.min(100, (r.playerZ / r.raceDistance) * 100)}%`;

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
      ctx.fillStyle = "rgba(8,14,28,0.85)";
      ctx.fillRect(0, 0, w, h);

      // Curved track guide
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(w / 2, h - 8);
      ctx.quadraticCurveTo(w / 2 + 12, h / 2, w / 2 - 4, 8);
      ctx.stroke();

      // Finish line dot
      ctx.fillStyle = "#ff6a00";
      ctx.fillRect(w / 2 - 10, 6, 20, 4);

      // AI Dots
      r.aiCars.forEach((ai) => {
        const pct = Math.min(1, Math.max(0, ai.z / r.raceDistance));
        const y = h - 10 - pct * (h - 20);
        const x = w / 2 + Math.sin(pct * Math.PI) * 6 + ai.x * 1.1;
        ctx.fillStyle = "#ff3b5c";
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Player Dot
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
        const a1 = a0 + sliceRad;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, a0, a1);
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
        ctx.fillText(s.label, r - 18, 0);
        ctx.restore();
      });

      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd000";
      ctx.fill();
    },

    triggerSpin(isBonus) {
      if (this.wheelSpinning) return;
      if (!isBonus && !Store.canSpinFree()) return;

      this.wheelSpinning = true;
      const winIdx = Math.floor(Math.random() * WHEEL_SLICES.length);
      const sliceDeg = 360 / WHEEL_SLICES.length;
      const targetMod = 360 - (winIdx * sliceDeg + sliceDeg / 2);
      this.wheelAngle += 1440 + ((targetMod - (this.wheelAngle % 360) + 360) % 360);

      const canvas = document.getElementById("wheel-canvas");
      canvas.style.transform = `rotate(${this.wheelAngle}deg)`;
      document.getElementById("wheel-result-text").textContent = "Spinning...";

      let ticks = 0;
      const tickInt = setInterval(() => {
        Sound.playTick();
        ticks++;
        if (ticks >= 12) clearInterval(tickInt);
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
      const freeBtn = document.getElementById("btn-spin-free");
      const adBtn = document.getElementById("btn-spin-ad");
      const canFree = Store.canSpinFree();
      freeBtn.style.display = canFree ? "inline-flex" : "none";
      adBtn.style.display = canFree ? "none" : "inline-flex";
    },

    /* ========== DAILY REWARDS ========== */
    openDailyModal() {
      const grid = document.getElementById("daily-grid");
      grid.innerHTML = "";
      const streak = Store.state.dailyStreak % DAILY_REWARDS.length;
      const canClaim = Store.canClaimDaily();
      DAILY_REWARDS.forEach((d, idx) => {
        const div = document.createElement("div");
        const isClaimed = idx < streak || (idx === streak && !canClaim);
        div.className = "daily-tile" + (idx === streak && canClaim ? " today" : "") + (isClaimed ? " claimed" : "");
        div.innerHTML = `<div>DAY ${d.day}</div><div style="color:#ffd000;margin-top:4px;">+${d.coins}</div><div style="color:#00e5ff;font-size:0.65rem;">+${d.stars}★</div>`;
        grid.appendChild(div);
      });
      const claimBtn = document.getElementById("btn-claim-daily");
      claimBtn.disabled = !canClaim;
      claimBtn.textContent = canClaim ? "CLAIM GIFT" : "CLAIMED TODAY";
      document.getElementById("modal-daily").classList.remove("hidden");
    },

    /* ========== BINDINGS ========== */
    _bindUI() {
      const open = (id) => document.getElementById(id).classList.remove("hidden");
      const close = (id) => document.getElementById(id).classList.add("hidden");

      // Close buttons
      document.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => {
          Sound.playClick();
          close(btn.getAttribute("data-close-modal"));
        });
      });

      // Main Menu
      document.getElementById("btn-menu-play").onclick = () => {
        Sound.playClick();
        this.setScreen("garage");
      };
      document.getElementById("btn-menu-exit").onclick = () => {
        Sound.playClick();
        if (window.AndroidBridge && typeof window.AndroidBridge.requestExit === "function") {
          window.AndroidBridge.requestExit();
        } else {
          open("modal-exit");
        }
      };
      document.getElementById("btn-open-settings").onclick = () => {
        Sound.playClick();
        this._syncSettingsUI();
        open("modal-settings");
      };
      document.getElementById("btn-open-spin").onclick = () => {
        Sound.playClick();
        document.getElementById("wheel-result-text").textContent = Store.canSpinFree() ? "Ready for your free daily spin!" : "Watch an ad to spin again!";
        this._syncSpinButtons();
        open("modal-spin");
      };
      document.getElementById("btn-open-daily").onclick = () => {
        Sound.playClick();
        this.openDailyModal();
      };
      document.getElementById("btn-watch-coins").onclick = () => {
        Sound.playClick();
        Ads.showRewarded("coins", () => {
          Store.addCoins(200);
          this.updateCurrencies();
          Sound.playCoin();
          this.showToast("+200 COINS!");
        });
      };

      // Bottom utility bar
      document.getElementById("btn-rate-us").onclick = () => {
        Sound.playClick();
        open("modal-rate");
      };
      document.getElementById("btn-resume-race").onclick = () => {
        Sound.playClick();
        if (this.hasSuspendedRace && this.race && !this.race.ended) {
          this.setScreen("race");
        } else {
          this.setScreen("garage");
        }
      };
      document.getElementById("btn-privacy").onclick = () => {
        Sound.playClick();
        open("modal-privacy");
      };
      document.getElementById("btn-more-games").onclick = () => {
        Sound.playClick();
        open("modal-more");
      };

      // Garage controls
      document.getElementById("btn-garage-back").onclick = () => {
        Sound.playClick();
        this.setScreen("menu");
      };
      document.getElementById("btn-garage-settings").onclick = () => {
        Sound.playClick();
        this._syncSettingsUI();
        open("modal-settings");
      };
      document.getElementById("btn-car-prev").onclick = () => {
        Sound.playClick();
        this.garageIndex = (this.garageIndex - 1 + CARS.length) % CARS.length;
        const c = CARS[this.garageIndex];
        if (Store.isUnlocked(c.id)) {
          Store.state.selectedCarId = c.id;
          Store.save();
        }
        this.engine.setShowroomCar(c);
        this.renderGarage();
      };
      document.getElementById("btn-car-next").onclick = () => {
        Sound.playClick();
        this.garageIndex = (this.garageIndex + 1) % CARS.length;
        const c = CARS[this.garageIndex];
        if (Store.isUnlocked(c.id)) {
          Store.state.selectedCarId = c.id;
          Store.save();
        }
        this.engine.setShowroomCar(c);
        this.renderGarage();
      };
      document.getElementById("btn-upgrade-car").onclick = () => {
        const c = CARS[this.garageIndex];
        if (!Store.isUnlocked(c.id)) {
          if (Store.unlockCar(c.id)) {
            Sound.playUpgrade();
            this.updateCurrencies();
            this.renderGarage();
          }
          return;
        }
        if (Store.upgradeCar(c.id)) {
          Sound.playUpgrade();
          this.updateCurrencies();
          this.renderGarage();
        }
      };
      document.getElementById("btn-garage-play").onclick = () => {
        const c = CARS[this.garageIndex];
        Sound.playClick();
        if (!Store.isUnlocked(c.id)) {
          if (Store.unlockCar(c.id)) {
            Sound.playUpgrade();
            this.updateCurrencies();
            this.renderGarage();
          } else {
            this.showToast("NEED MORE COINS");
          }
          return;
        }
        Store.state.selectedCarId = c.id;
        Store.save();
        this.startNewRace();
      };

      // Spin Wheel & Daily
      document.getElementById("btn-spin-free").onclick = () => this.triggerSpin(false);
      document.getElementById("btn-spin-ad").onclick = () => {
        Sound.playClick();
        Ads.showRewarded("spin", () => this.triggerSpin(true));
      };
      document.getElementById("btn-claim-daily").onclick = () => {
        const reward = Store.claimDaily();
        if (reward) {
          Sound.playVictory();
          this.updateCurrencies();
          this.updateBadges();
          this.openDailyModal();
          this.showToast(`+${reward.coins} COINS`);
        }
      };

      // Settings Toggles
      document.getElementById("toggle-sound").onclick = () => {
        Store.state.soundEnabled = !Store.state.soundEnabled;
        Store.save();
        Sound.syncMute();
        this._syncSettingsUI();
        if (Store.state.soundEnabled) Sound.playClick();
      };
      document.getElementById("toggle-vibe").onclick = () => {
        Store.state.vibrationEnabled = !Store.state.vibrationEnabled;
        Store.save();
        this._syncSettingsUI();
        if (Store.state.vibrationEnabled) Sound.vibrate(40);
      };

      // Rate Us confirm
      document.getElementById("btn-rate-submit").onclick = () => {
        if (!Store.state.ratedApp) {
          Store.state.ratedApp = true;
          Store.addStars(5);
          this.updateCurrencies();
        }
        Sound.playVictory();
        close("modal-rate");
        this.showToast("THANKS! +5 STARS");
      };

      // Race Pause & Modals
      document.getElementById("btn-race-pause").onclick = () => {
        Sound.playClick();
        this.paused = true;
        Sound.updateEngine(0, false, false);
        open("modal-pause");
      };
      document.getElementById("btn-pause-resume").onclick = () => {
        Sound.playClick();
        this.paused = false;
        close("modal-pause");
      };
      document.getElementById("btn-pause-restart").onclick = () => {
        Sound.playClick();
        close("modal-pause");
        this.startNewRace();
      };
      document.getElementById("btn-pause-garage").onclick = () => {
        Sound.playClick();
        close("modal-pause");
        this.setScreen("garage");
      };
      document.getElementById("btn-pause-menu").onclick = () => {
        Sound.playClick();
        close("modal-pause");
        this.setScreen("menu");
      };

      // Crash / Revive Modal
      document.getElementById("btn-crash-revive").onclick = () => {
        Sound.playClick();
        close("modal-crash");
        Ads.showRewarded(
          "revive",
          () => {
            if (!this.race) return;
            this.race.revivedOnce = true;
            this.race.ended = false;
            this.race.health = 100;
            this.race.nitro = 100;
            this.race.hitCooldown = 2.0;
            this.race.speedMs = Math.max(28, this.race.maxSpeedMs * 0.72);
            Sound.startEngine();
            this.showToast("REVIVED! SHIELD ON");
          },
          () => {
            open("modal-crash");
          }
        );
      };
      document.getElementById("btn-crash-restart").onclick = () => {
        Sound.playClick();
        close("modal-crash");
        this.startNewRace();
      };
      document.getElementById("btn-crash-menu").onclick = () => {
        Sound.playClick();
        close("modal-crash");
        this.setScreen("menu");
      };

      // Finish Modal
      document.getElementById("btn-finish-again").onclick = () => {
        Sound.playClick();
        close("modal-finish");
        this.startNewRace();
      };
      document.getElementById("btn-finish-garage").onclick = () => {
        Sound.playClick();
        close("modal-finish");
        this.setScreen("garage");
      };
      document.getElementById("btn-finish-menu").onclick = () => {
        Sound.playClick();
        close("modal-finish");
        this.setScreen("menu");
      };

      document.getElementById("btn-exit-confirm").onclick = () => {
        close("modal-exit");
        if (window.AndroidBridge && typeof window.AndroidBridge.closeApp === "function") {
          window.AndroidBridge.closeApp();
        } else {
          this.showToast("CLOSE TAB TO EXIT");
        }
      };
    },

    _syncSettingsUI() {
      const sBtn = document.getElementById("toggle-sound");
      const vBtn = document.getElementById("toggle-vibe");
      sBtn.textContent = Store.state.soundEnabled ? "ON" : "OFF";
      sBtn.className = "toggle-btn " + (Store.state.soundEnabled ? "on" : "off");
      vBtn.textContent = Store.state.vibrationEnabled ? "ON" : "OFF";
      vBtn.className = "toggle-btn " + (Store.state.vibrationEnabled ? "on" : "off");
    },

    _bindControls() {
      const bindHold = (id, key) => {
        const el = document.getElementById(id);
        if (!el) return;
        const down = (e) => {
          e.preventDefault();
          this.input[key] = true;
          el.classList.add(key === "nitro" ? "active" : "pressed");
          Sound.ensureContext();
        };
        const up = (e) => {
          e.preventDefault();
          this.input[key] = false;
          el.classList.remove("pressed", "active");
        };
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
        el.addEventListener("pointerleave", up);
      };

      bindHold("ctrl-left", "left");
      bindHold("ctrl-right", "right");
      bindHold("ctrl-brake", "brake");
      bindHold("ctrl-nitro", "nitro");

      // Keyboard support for desktop/browser testing
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "race") return;
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.input.left = true;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.input.right = true;
        if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") this.input.brake = true;
        if (e.key === " " || e.key === "Shift" || e.key === "n" || e.key === "N") this.input.nitro = true;
      });
      window.addEventListener("keyup", (e) => {
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.input.left = false;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.input.right = false;
        if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") this.input.brake = false;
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
        Sound.updateEngine(0, false, false);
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

  window.EpicDriveApp = App;
  document.addEventListener("DOMContentLoaded", () => App.init());
})();
