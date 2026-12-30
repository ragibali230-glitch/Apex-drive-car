/* Epic Drive Car — Game Data & Persistent Store (localStorage) */
(function () {
  "use strict";

  const STORAGE_KEY = "epic_drive_car_save_v1";

  const CARS = [
    {
      id: "viper",
      name: "VIPER GT-X",
      brand: "OBS-RS",
      price: 0,
      color: "#141821",
      secondaryColor: "#ff6a00",
      caliperColor: "#ff6a00",
      metalness: 0.9,
      roughness: 0.16,
      spoilerStyle: "gt",
      bodyStyle: "coupe",
      baseStats: { speed: 72, handling: 76, grip: 74, torque: 70 },
      maxSpeedKmh: 288
    },
    {
      id: "solaris",
      name: "SOLARIS SV",
      brand: "LAMB-V",
      price: 600,
      color: "#f5c400",
      secondaryColor: "#181a20",
      caliperColor: "#ff3b30",
      metalness: 0.85,
      roughness: 0.18,
      spoilerStyle: "wide",
      bodyStyle: "wedge",
      baseStats: { speed: 80, handling: 78, grip: 80, torque: 78 },
      maxSpeedKmh: 308
    },
    {
      id: "azure",
      name: "AZURE PHANTOM",
      brand: "BUGA-X",
      price: 1200,
      color: "#0077ff",
      secondaryColor: "#00f0ff",
      caliperColor: "#00f0ff",
      metalness: 0.92,
      roughness: 0.14,
      spoilerStyle: "ducktail",
      bodyStyle: "hyper",
      baseStats: { speed: 86, handling: 82, grip: 84, torque: 84 },
      maxSpeedKmh: 326
    },
    {
      id: "crimson",
      name: "CRIMSON APEX",
      brand: "FERR-Z",
      price: 2000,
      color: "#e01a22",
      secondaryColor: "#141418",
      caliperColor: "#ffd000",
      metalness: 0.88,
      roughness: 0.15,
      spoilerStyle: "gt",
      bodyStyle: "wedge",
      baseStats: { speed: 91, handling: 88, grip: 86, torque: 89 },
      maxSpeedKmh: 342
    },
    {
      id: "hyperion",
      name: "HYPERION W16",
      brand: "KOEN-E",
      price: 3500,
      color: "#f0f4ff",
      secondaryColor: "#ffaa00",
      caliperColor: "#ffaa00",
      metalness: 0.82,
      roughness: 0.12,
      spoilerStyle: "twin",
      bodyStyle: "hyper",
      baseStats: { speed: 96, handling: 94, grip: 95, torque: 96 },
      maxSpeedKmh: 365
    }
  ];

  const ENVIRONMENTS = [
    {
      id: "neon",
      name: "NEON NIGHT CITY",
      badge: "NIGHT",
      description: "Reflective wet asphalt, glowing pink & cyan billboards, skyscraper horizon.",
      skyTop: "#090624",
      skyMid: "#200b4d",
      skyBottom: "#5c176d",
      fogColor: "#1d0c3b",
      fogNear: 55,
      fogFar: 240,
      roadColor: "#151726",
      shoulderColor: "#1b1033",
      stripeColor: "#00f0ff",
      accentColor: "#ff2e93",
      accentAlt: "#00f0ff",
      sunColor: "#ff2e93",
      sunY: 0.18,
      groundColor: "#0d0821",
      ambientIntensity: 0.65,
      hemiSky: "#6f42c1",
      hemiGround: "#160826",
      dirColor: "#a8e6ff",
      dirIntensity: 1.05,
      distanceMeters: 2200,
      previewGradient: "linear-gradient(135deg, #0b0628 0%, #3d0f66 55%, #ff2e93 100%)"
    },
    {
      id: "mountain",
      name: "MOUNTAIN HIGHWAY",
      badge: "DAY",
      description: "Bright alpine sky, crisp dashed asphalt, pine forests & snowy peaks.",
      skyTop: "#1f78c8",
      skyMid: "#5bb2f0",
      skyBottom: "#d8eeff",
      fogColor: "#b8dcfa",
      fogNear: 75,
      fogFar: 320,
      roadColor: "#2d3138",
      shoulderColor: "#63725b",
      stripeColor: "#f7f7f7",
      accentColor: "#ffb703",
      accentAlt: "#3b82f6",
      sunColor: "#fff4cf",
      sunY: 0.45,
      groundColor: "#396e3c",
      ambientIntensity: 0.85,
      hemiSky: "#b7e1ff",
      hemiGround: "#3b5932",
      dirColor: "#fff6dc",
      dirIntensity: 1.75,
      distanceMeters: 2400,
      previewGradient: "linear-gradient(135deg, #1d70b8 0%, #6cbcf5 55%, #e8f5ff 100%)"
    },
    {
      id: "sunset",
      name: "SUNSET BEACH COAST",
      badge: "SUNSET",
      description: "Golden-hour ocean horizon, palm trees lining the highway & coast billboards.",
      skyTop: "#2c1b59",
      skyMid: "#c94b4b",
      skyBottom: "#ffbd59",
      fogColor: "#f08a5d",
      fogNear: 65,
      fogFar: 280,
      roadColor: "#26252c",
      shoulderColor: "#d9b077",
      stripeColor: "#ffd166",
      accentColor: "#ff7b00",
      accentAlt: "#00d4ff",
      sunColor: "#ffe07a",
      sunY: 0.22,
      groundColor: "#147299",
      ambientIntensity: 0.78,
      hemiSky: "#ffb36b",
      hemiGround: "#294d66",
      dirColor: "#ffd08a",
      dirIntensity: 1.55,
      distanceMeters: 2500,
      previewGradient: "linear-gradient(135deg, #331954 0%, #d4513b 52%, #ffcb5c 100%)"
    }
  ];

  const WHEEL_SLICES = [
    { label: "50", coins: 50, color: "#1f2937" },
    { label: "150", coins: 150, color: "#ff6a00" },
    { label: "100", coins: 100, color: "#0ea5e9" },
    { label: "300", coins: 300, color: "#eab308" },
    { label: "75", coins: 75, color: "#6d28d9" },
    { label: "500", coins: 500, color: "#10b981" },
    { label: "120", coins: 120, color: "#ef4444" },
    { label: "200", coins: 200, color: "#f97316" }
  ];

  const DAILY_REWARDS = [
    { day: 1, coins: 100, stars: 1 },
    { day: 2, coins: 150, stars: 2 },
    { day: 3, coins: 250, stars: 2 },
    { day: 4, coins: 350, stars: 3 },
    { day: 5, coins: 450, stars: 4 },
    { day: 6, coins: 600, stars: 5 },
    { day: 7, coins: 1000, stars: 8 }
  ];

  const DEFAULT_SAVE = {
    coins: 850,
    stars: 12,
    unlockedCars: ["viper"],
    selectedCarId: "viper",
    selectedEnvId: "neon",
    upgrades: {
      viper: { speed: 1, handling: 1, grip: 1, torque: 1 },
      solaris: { speed: 0, handling: 0, grip: 0, torque: 0 },
      azure: { speed: 0, handling: 0, grip: 0, torque: 0 },
      crimson: { speed: 0, handling: 0, grip: 0, torque: 0 },
      hyperion: { speed: 0, handling: 0, grip: 0, torque: 0 }
    },
    racesCompleted: 0,
    bestTimes: {},
    lastSpinDate: "",
    lastDailyDate: "",
    dailyStreak: 0,
    soundEnabled: true,
    vibrationEnabled: true,
    ratedApp: false,
    version: "v1.0.0"
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  const Store = {
    state: clone(DEFAULT_SAVE),

    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.state = Object.assign(clone(DEFAULT_SAVE), parsed);
          if (!this.state.upgrades) this.state.upgrades = clone(DEFAULT_SAVE.upgrades);
          if (!Array.isArray(this.state.unlockedCars) || !this.state.unlockedCars.length) {
            this.state.unlockedCars = ["viper"];
          }
          if (!this.state.bestTimes) this.state.bestTimes = {};
        }
      } catch (_e) {
        this.state = clone(DEFAULT_SAVE);
      }
      return this.state;
    },

    save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch (_e) {
        /* ignore storage quota errors */
      }
    },

    getCar(id) {
      return CARS.find((c) => c.id === id) || CARS[0];
    },

    getSelectedCar() {
      return this.getCar(this.state.selectedCarId);
    },

    getEnv(id) {
      return ENVIRONMENTS.find((e) => e.id === id) || ENVIRONMENTS[0];
    },

    getSelectedEnv() {
      return this.getEnv(this.state.selectedEnvId);
    },

    getCarUpgrades(carId) {
      if (!this.state.upgrades[carId]) {
        this.state.upgrades[carId] = { speed: 0, handling: 0, grip: 0, torque: 0 };
      }
      return this.state.upgrades[carId];
    },

    getEffectiveStats(carId) {
      const car = this.getCar(carId);
      const up = this.getCarUpgrades(carId);
      const clamp = (v) => Math.min(100, Math.round(v));
      return {
        speed: clamp(car.baseStats.speed + up.speed * 4),
        handling: clamp(car.baseStats.handling + up.handling * 4),
        grip: clamp(car.baseStats.grip + up.grip * 4),
        torque: clamp(car.baseStats.torque + up.torque * 4)
      };
    },

    getUpgradeCost(carId) {
      const up = this.getCarUpgrades(carId);
      const total = up.speed + up.handling + up.grip + up.torque;
      return 120 + total * 70;
    },

    canUpgrade(carId) {
      const up = this.getCarUpgrades(carId);
      const maxed = up.speed >= 5 && up.handling >= 5 && up.grip >= 5 && up.torque >= 5;
      return !maxed && this.state.coins >= this.getUpgradeCost(carId);
    },

    upgradeCar(carId) {
      const up = this.getCarUpgrades(carId);
      const cost = this.getUpgradeCost(carId);
      if (this.state.coins < cost) return false;
      const keys = ["speed", "handling", "grip", "torque"];
      const avail = keys.filter((k) => up[k] < 5);
      if (!avail.length) return false;
      avail.sort((a, b) => up[a] - up[b]);
      up[avail[0]] += 1;
      this.state.coins -= cost;
      this.save();
      return avail[0];
    },

    addCoins(amount) {
      this.state.coins = Math.max(0, Math.round(this.state.coins + amount));
      this.save();
    },

    addStars(amount) {
      this.state.stars = Math.max(0, Math.round(this.state.stars + amount));
      this.save();
    },

    unlockCar(carId) {
      const car = this.getCar(carId);
      if (this.state.unlockedCars.includes(carId)) return true;
      if (this.state.coins < car.price) return false;
      this.state.coins -= car.price;
      this.state.unlockedCars.push(carId);
      this.state.selectedCarId = carId;
      this.save();
      return true;
    },

    isUnlocked(carId) {
      return this.state.unlockedCars.includes(carId);
    },

    canSpinFree() {
      return this.state.lastSpinDate !== todayKey();
    },

    markSpun() {
      this.state.lastSpinDate = todayKey();
      this.save();
    },

    canClaimDaily() {
      return this.state.lastDailyDate !== todayKey();
    },

    claimDaily() {
      if (!this.canClaimDaily()) return null;
      const idx = this.state.dailyStreak % DAILY_REWARDS.length;
      const reward = DAILY_REWARDS[idx];
      this.state.dailyStreak = (this.state.dailyStreak + 1) % DAILY_REWARDS.length;
      this.state.lastDailyDate = todayKey();
      this.state.coins += reward.coins;
      this.state.stars += reward.stars;
      this.save();
      return reward;
    },

    todayKey
  };

  Store.load();

  window.GameData = {
    CARS,
    ENVIRONMENTS,
    WHEEL_SLICES,
    DAILY_REWARDS,
    Store
  };
})();
