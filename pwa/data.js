/* Apex Drive Car — Game Data, 4 Daytime Environments, Color Palette & localStorage Store */
(function () {
  "use strict";

  const STORAGE_KEY = "apex_drive_car_save_v2";

  const CAR_COLORS = [
    { id: "red", name: "Racing Red", hex: "#e01a22", metalness: 0.85, roughness: 0.17 },
    { id: "orange", name: "Sunset Orange", hex: "#ff6a00", metalness: 0.86, roughness: 0.16 },
    { id: "blue", name: "Electric Blue", hex: "#0077ff", metalness: 0.9, roughness: 0.15 },
    { id: "green", name: "Emerald Green", hex: "#00b862", metalness: 0.84, roughness: 0.18 },
    { id: "white", name: "Pearl White", hex: "#f0f4ff", metalness: 0.58, roughness: 0.14 },
    { id: "black", name: "Matte Black", hex: "#1a1d24", metalness: 0.35, roughness: 0.55 }
  ];

  const CARS = [
    {
      id: "apex_gt",
      name: "APEX GT-R",
      brand: "SUPERCOUPE",
      price: 0,
      color: "#f5f7fa",
      defaultColorId: "white",
      secondaryColor: "#141820",
      caliperColor: "#ff2a2a",
      metalness: 0.45,
      roughness: 0.12,
      spoilerStyle: "gt",
      bodyStyle: "coupe",
      baseStats: { speed: 78, handling: 80, grip: 76, torque: 74 },
      maxSpeedKmh: 298
    },
    {
      id: "solaris_sv",
      name: "SOLARIS SV",
      brand: "TRACK WEDGE",
      price: 600,
      color: "#f5f7fa",
      defaultColorId: "white",
      secondaryColor: "#111318",
      caliperColor: "#ffd000",
      metalness: 0.45,
      roughness: 0.12,
      spoilerStyle: "wide",
      bodyStyle: "wedge",
      baseStats: { speed: 84, handling: 82, grip: 82, torque: 80 },
      maxSpeedKmh: 316
    },
    {
      id: "trail_blazer",
      name: "TITAN 4X4",
      brand: "OFF-ROAD SUV",
      price: 900,
      color: "#f5f7fa",
      defaultColorId: "white",
      secondaryColor: "#1d222b",
      caliperColor: "#ff6a00",
      metalness: 0.42,
      roughness: 0.18,
      spoilerStyle: "rack",
      bodyStyle: "suv",
      baseStats: { speed: 76, handling: 84, grip: 94, torque: 92 },
      maxSpeedKmh: 286
    },
    {
      id: "azure_hyper",
      name: "AZURE V12",
      brand: "HYPERCAR",
      price: 1600,
      color: "#f5f7fa",
      defaultColorId: "white",
      secondaryColor: "#0a1628",
      caliperColor: "#00e5ff",
      metalness: 0.48,
      roughness: 0.1,
      spoilerStyle: "ducktail",
      bodyStyle: "hyper",
      baseStats: { speed: 91, handling: 87, grip: 86, torque: 88 },
      maxSpeedKmh: 342
    },
    {
      id: "hyperion_w16",
      name: "HYPERION W16",
      brand: "APEX EDITION",
      price: 2800,
      color: "#f5f7fa",
      defaultColorId: "white",
      secondaryColor: "#141821",
      caliperColor: "#ffaa00",
      metalness: 0.48,
      roughness: 0.1,
      spoilerStyle: "twin",
      bodyStyle: "hyper",
      baseStats: { speed: 96, handling: 94, grip: 95, torque: 96 },
      maxSpeedKmh: 368
    }
  ];

  const ENVIRONMENTS = [
    {
      id: "mountain",
      name: "SUNNY MOUNTAIN",
      shortName: "Mountain",
      badge: "HIGHWAY",
      surface: "asphalt",
      description: "Clean asphalt highway, crisp white lines, green pine hills & snowy peaks.",
      skyTop: "#1a75d2",
      skyMid: "#5bb5f7",
      skyBottom: "#d8f0ff",
      fogColor: "#b9dffa",
      fogNear: 90,
      fogFar: 360,
      roadColor: "#2f353d",
      shoulderColor: "#638554",
      stripeColor: "#ffffff",
      accentColor: "#ffffff",
      accentAlt: "#d94126",
      sunColor: "#fff8db",
      sunY: 0.42,
      groundColor: "#3c7a42",
      ambientIntensity: 0.92,
      hemiSky: "#cbe9ff",
      hemiGround: "#476938",
      dirColor: "#fff6dd",
      dirIntensity: 1.85,
      distanceMeters: 2400,
      bumpFactor: 0.0,
      splashColor: null,
      previewGradient: "linear-gradient(135deg, #1b72c9 0%, #6ac2fa 58%, #eaf6ff 100%)"
    },
    {
      id: "beach",
      name: "BEACH COAST",
      shortName: "Beach",
      badge: "COAST",
      surface: "asphalt",
      description: "Bright golden daylight, turquoise ocean, warm sand & swaying palm trees.",
      skyTop: "#0e85d6",
      skyMid: "#4ec2f2",
      skyBottom: "#ffe9b8",
      fogColor: "#cceeff",
      fogNear: 85,
      fogFar: 340,
      roadColor: "#353a42",
      shoulderColor: "#ebd09c",
      stripeColor: "#fffae0",
      accentColor: "#ffd166",
      accentAlt: "#00b4d8",
      sunColor: "#fff2a8",
      sunY: 0.36,
      groundColor: "#1499b5",
      ambientIntensity: 0.94,
      hemiSky: "#bfefff",
      hemiGround: "#b89f6e",
      dirColor: "#fff0c2",
      dirIntensity: 1.9,
      distanceMeters: 2500,
      bumpFactor: 0.0,
      splashColor: null,
      previewGradient: "linear-gradient(135deg, #0096c7 0%, #48cae4 55%, #f4d35e 100%)"
    },
    {
      id: "mud",
      name: "OFF-ROAD MUD",
      shortName: "Mud Trail",
      badge: "DIRT",
      surface: "mud",
      description: "Rugged brown dirt & mud trail, bumps, boulders, forest trees & mud splashes.",
      skyTop: "#3385c6",
      skyMid: "#7ec0e6",
      skyBottom: "#e8f2dc",
      fogColor: "#cbd8c2",
      fogNear: 75,
      fogFar: 300,
      roadColor: "#634329",
      shoulderColor: "#4f6b32",
      stripeColor: "#8c6541",
      accentColor: "#422b18",
      accentAlt: "#7a5230",
      sunColor: "#fff1c7",
      sunY: 0.38,
      groundColor: "#4a6e34",
      ambientIntensity: 0.88,
      hemiSky: "#d4ebff",
      hemiGround: "#4f3822",
      dirColor: "#ffefd1",
      dirIntensity: 1.75,
      distanceMeters: 2100,
      bumpFactor: 1.0,
      splashColor: "#5c3b1e",
      previewGradient: "linear-gradient(135deg, #4b6e32 0%, #7d522e 55%, #c29b61 100%)"
    },
    {
      id: "river",
      name: "RIVER CROSSING",
      shortName: "River",
      badge: "WATER",
      surface: "river",
      description: "Bright rocky riverbed road with shimmering shallow water & tire splashes.",
      skyTop: "#1b80d4",
      skyMid: "#62bef5",
      skyBottom: "#e1f7ff",
      fogColor: "#c5eafa",
      fogNear: 80,
      fogFar: 310,
      roadColor: "#2f7fa3",
      shoulderColor: "#8f8c7d",
      stripeColor: "#8be0f7",
      accentColor: "#6d706b",
      accentAlt: "#c7f2ff",
      sunColor: "#fffce3",
      sunY: 0.4,
      groundColor: "#2a6e3f",
      ambientIntensity: 0.96,
      hemiSky: "#d4f2ff",
      hemiGround: "#3b6e80",
      dirColor: "#ffffff",
      dirIntensity: 1.9,
      distanceMeters: 2200,
      bumpFactor: 0.45,
      splashColor: "#b8f2ff",
      previewGradient: "linear-gradient(135deg, #0077b6 0%, #48cae4 55%, #caf0f8 100%)"
    }
  ];

  const WHEEL_SLICES = [
    { label: "50", coins: 50, color: "#0284c7" },
    { label: "150", coins: 150, color: "#f97316" },
    { label: "100", coins: 100, color: "#10b981" },
    { label: "300", coins: 300, color: "#eab308" },
    { label: "75", coins: 75, color: "#6366f1" },
    { label: "500", coins: 500, color: "#059669" },
    { label: "120", coins: 120, color: "#ef4444" },
    { label: "200", coins: 200, color: "#f59e0b" }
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
    coins: 950,
    stars: 12,
    unlockedCars: ["apex_gt"],
    selectedCarId: "apex_gt",
    selectedEnvId: "mountain",
    carColors: {},
    upgrades: {
      apex_gt: { speed: 1, handling: 1, grip: 1, torque: 1 },
      solaris_sv: { speed: 0, handling: 0, grip: 0, torque: 0 },
      trail_blazer: { speed: 0, handling: 0, grip: 0, torque: 0 },
      azure_hyper: { speed: 0, handling: 0, grip: 0, torque: 0 },
      hyperion_w16: { speed: 0, handling: 0, grip: 0, torque: 0 }
    },
    racesCompleted: 0,
    bestTimes: {},
    lastSpinDate: "",
    lastDailyDate: "",
    dailyStreak: 0,
    soundEnabled: true,
    vibrationEnabled: true,
    controlMode: "arrows",
    ratedApp: false,
    version: "v2.2.0"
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
        const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("epic_drive_car_save_v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          this.state = Object.assign(clone(DEFAULT_SAVE), parsed);
          if (!this.state.upgrades) this.state.upgrades = clone(DEFAULT_SAVE.upgrades);
          if (!this.state.carColors) this.state.carColors = {};
          if (!CARS.some((c) => c.id === this.state.selectedCarId)) {
            this.state.selectedCarId = "apex_gt";
          }
          if (!Array.isArray(this.state.unlockedCars) || !this.state.unlockedCars.includes("apex_gt")) {
            this.state.unlockedCars = ["apex_gt"];
          }
          if (!ENVIRONMENTS.some((e) => e.id === this.state.selectedEnvId)) {
            this.state.selectedEnvId = "mountain";
          }
          if (!["arrows", "wheel", "tilt"].includes(this.state.controlMode)) {
            this.state.controlMode = "arrows";
          }
          this.state.version = "v2.2.0";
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
        /* ignore quota errors */
      }
    },

    getCarColor(carId) {
      const car = this.getCar(carId);
      const colorId = this.state.carColors[carId] || car.defaultColorId || "white";
      return CAR_COLORS.find((c) => c.id === colorId) || CAR_COLORS.find((c) => c.id === "white") || CAR_COLORS[0];
    },

    setCarColor(carId, colorId) {
      if (!CAR_COLORS.some((c) => c.id === colorId)) return;
      this.state.carColors[carId] = colorId;
      this.save();
    },

    getCarWithPaint(carId) {
      const base = this.getCar(carId);
      const paint = this.getCarColor(carId);
      return Object.assign({}, base, {
        color: paint.hex,
        metalness: paint.metalness,
        roughness: paint.roughness
      });
    },

    getCar(id) {
      return CARS.find((c) => c.id === id) || CARS[0];
    },

    getSelectedCar() {
      return this.getCarWithPaint(this.state.selectedCarId);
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
    CAR_COLORS,
    CARS,
    ENVIRONMENTS,
    WHEEL_SLICES,
    DAILY_REWARDS,
    Store
  };
})();
