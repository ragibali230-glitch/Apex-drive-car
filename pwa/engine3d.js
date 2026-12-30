/* Epic Drive Car — High-Craft Three.js 3D Engine (Showroom Garage + 3 Racing Environments) */
(function () {
  "use strict";

  const ROAD_WIDTH = 16.5;
  const LANE_X = [-5.4, -1.8, 1.8, 5.4];
  const SEG_LENGTH = 26;
  const VISIBLE_SEGS = 14;

  class ThreeEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.THREE = window.THREE;
      this.mode = "menu"; // "menu" | "garage" | "race"
      this.env = window.GameData.Store.getSelectedEnv();
      this.carDef = window.GameData.Store.getSelectedCar();
      this.yawAngle = 0.58;
      this.dragYawVel = 0;
      this.isDragging = false;
      this.lastDragX = 0;
      this.shakeMag = 0;
      this.time = 0;

      this._initRenderer();
      this._initShowroom();
      this._initRaceWorld();
      this._bindDrag();
    }

    _initRenderer() {
      const THREE = this.THREE;
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: "high-performance"
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (THREE.SRGBColorSpace) {
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      }
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping || THREE.NoToneMapping;
      this.renderer.toneMappingExposure = 1.15;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.2, 420);

      this.hemiLight = new THREE.HemisphereLight(0xaaccff, 0x1a1e2e, 0.85);
      this.scene.add(this.hemiLight);

      this.dirLight = new THREE.DirectionalLight(0xffffff, 1.45);
      this.dirLight.position.set(16, 26, 18);
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.width = 1024;
      this.dirLight.shadow.mapSize.height = 1024;
      this.dirLight.shadow.camera.near = 2;
      this.dirLight.shadow.camera.far = 90;
      const d = 22;
      this.dirLight.shadow.camera.left = -d;
      this.dirLight.shadow.camera.right = d;
      this.dirLight.shadow.camera.top = d;
      this.dirLight.shadow.camera.bottom = -d;
      this.scene.add(this.dirLight);

      this.rimLight = new THREE.PointLight(0xff6a00, 1.8, 30);
      this.rimLight.position.set(-5, 3.2, -5.5);
      this.scene.add(this.rimLight);

      this.cyanLight = new THREE.PointLight(0x00d8ff, 1.5, 28);
      this.cyanLight.position.set(5.5, 3.6, 4.5);
      this.scene.add(this.cyanLight);

      this.resize();
    }

    _initShowroom() {
      const THREE = this.THREE;
      this.showroomGroup = new THREE.Group();

      // Studio dark reflective floor
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0x0b101b,
        metalness: 0.78,
        roughness: 0.22
      });
      const floor = new THREE.Mesh(new THREE.CircleGeometry(32, 48), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      this.showroomGroup.add(floor);

      // Circular turntable pedestal
      const pedMat = new THREE.MeshStandardMaterial({
        color: 0x161d2e,
        metalness: 0.7,
        roughness: 0.25
      });
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.9, 0.24, 48), pedMat);
      pedestal.position.y = 0.12;
      pedestal.receiveShadow = true;
      this.showroomGroup.add(pedestal);

      // Glowing neon turntable ring
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xff6a00 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.58, 0.045, 10, 64), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.24;
      this.showroomGroup.add(ring);
      this.turntableRing = ring;

      const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(4.6, 0.025, 8, 64),
        new THREE.MeshBasicMaterial({ color: 0x00d8ff, transparent: true, opacity: 0.65 })
      );
      outerRing.rotation.x = Math.PI / 2;
      outerRing.position.y = 0.04;
      this.showroomGroup.add(outerRing);

      // Overhead studio LED light bars
      const stripMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff });
      [-2.8, 0, 2.8].forEach((x) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 10), stripMat);
        bar.position.set(x, 5.8, -0.5);
        this.showroomGroup.add(bar);
      });

      // Architectural garage backdrop pillars + orange/cyan accents
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x111726, metalness: 0.3, roughness: 0.75 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(28, 9, 0.5), wallMat);
      backWall.position.set(0, 4.5, -10.5);
      this.showroomGroup.add(backWall);

      const accentStrip = new THREE.Mesh(new THREE.BoxGeometry(22, 0.14, 0.12), new THREE.MeshBasicMaterial({ color: 0xff6a00 }));
      accentStrip.position.set(0, 0.9, -10.2);
      this.showroomGroup.add(accentStrip);

      const cyanStrip = new THREE.Mesh(new THREE.BoxGeometry(22, 0.1, 0.12), new THREE.MeshBasicMaterial({ color: 0x00d8ff }));
      cyanStrip.position.set(0, 5.2, -10.2);
      this.showroomGroup.add(cyanStrip);

      for (let i = -3; i <= 3; i++) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 9, 0.8), new THREE.MeshStandardMaterial({ color: 0x192236, metalness: 0.5, roughness: 0.4 }));
        pillar.position.set(i * 3.8, 4.5, -9.8);
        this.showroomGroup.add(pillar);
      }

      // Car pivot on top of pedestal
      this.showroomCarPivot = new THREE.Group();
      this.showroomCarPivot.position.y = 0.24;
      this.showroomGroup.add(this.showroomCarPivot);

      this.setShowroomCar(this.carDef);
      this.scene.add(this.showroomGroup);
    }

    _initRaceWorld() {
      const THREE = this.THREE;
      this.raceGroup = new THREE.Group();
      this.raceGroup.visible = false;

      // Sky dome gradient texture
      this.skyGeo = new THREE.SphereGeometry(280, 24, 16);
      this.skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false });
      this.skyMesh = new THREE.Mesh(this.skyGeo, this.skyMat);
      this.raceGroup.add(this.skyMesh);

      // Sun / Moon disc
      this.sunDisc = new THREE.Mesh(
        new THREE.CircleGeometry(22, 32),
        new THREE.MeshBasicMaterial({ color: 0xffe07a, fog: false })
      );
      this.sunDisc.position.set(0, 48, 220);
      this.raceGroup.add(this.sunDisc);

      // Wide ground plane (grass / ocean / dark city floor)
      this.groundMat = new THREE.MeshStandardMaterial({ color: 0x101022, roughness: 0.85, metalness: 0.1 });
      this.groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(520, 620), this.groundMat);
      this.groundPlane.rotation.x = -Math.PI / 2;
      this.groundPlane.position.set(0, -0.08, 160);
      this.groundPlane.receiveShadow = true;
      this.raceGroup.add(this.groundPlane);

      // Dynamic road segments group
      this.roadSegments = [];
      this.propsGroup = new THREE.Group();
      this.raceGroup.add(this.propsGroup);

      // Checkered Finish Gantry
      this.finishGantry = this._buildFinishGantry();
      this.finishGantry.visible = false;
      this.raceGroup.add(this.finishGantry);

      // Entity pools
      this.playerCar = null;
      this.aiMeshes = [];
      this.trafficMeshes = [];
      this.coinMeshes = [];

      this.entityGroup = new THREE.Group();
      this.raceGroup.add(this.entityGroup);

      this.scene.add(this.raceGroup);
      this._buildRoadSegments();
    }

    _buildFinishGantry() {
      const THREE = this.THREE;
      const g = new THREE.Group();
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x222634, metalness: 0.7, roughness: 0.3 });
      [-ROAD_WIDTH / 2 - 0.8, ROAD_WIDTH / 2 + 0.8].forEach((x) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.2, 0.9), pillarMat);
        p.position.set(x, 4.1, 0);
        g.add(p);
      });

      // Checkered banner canvas texture
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 128;
      const ctx = c.getContext("2d");
      const sq = 32;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? "#ffffff" : "#111111";
          ctx.fillRect(x * sq, y * sq, sq, sq);
        }
      }
      ctx.fillStyle = "rgba(255,106,0,0.9)";
      ctx.fillRect(140, 34, 232, 60);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 40px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("FINISH", 256, 65);

      const tex = new THREE.CanvasTexture(c);
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD_WIDTH + 2.4, 2.2, 0.4),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      banner.position.set(0, 7.2, 0);
      g.add(banner);
      return g;
    }

    _makeSkyTexture(env) {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 256;
      const ctx = c.getContext("2d");
      const grd = ctx.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0.0, env.skyTop);
      grd.addColorStop(0.45, env.skyMid);
      grd.addColorStop(0.65, env.skyBottom);
      grd.addColorStop(1.0, env.groundColor);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, 64, 256);
      const tex = new this.THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    _makeRoadTexture(env) {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");
      ctx.fillStyle = env.roadColor;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle asphalt grain
      for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.08)";
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 6);
      }

      // Edge neon / crisp stripes
      ctx.fillStyle = env.accentColor;
      ctx.fillRect(10, 0, 14, 512);
      ctx.fillRect(488, 0, 14, 512);

      // Dashed lane dividers (4 lanes)
      ctx.fillStyle = env.stripeColor;
      [134, 252, 370].forEach((lx) => {
        ctx.fillRect(lx, 20, 8, 180);
        ctx.fillRect(lx, 276, 8, 180);
      });

      const tex = new this.THREE.CanvasTexture(c);
      tex.wrapS = this.THREE.RepeatWrapping;
      tex.wrapT = this.THREE.RepeatWrapping;
      return tex;
    }

    _buildRoadSegments() {
      const THREE = this.THREE;
      this.roadSegments.forEach((seg) => this.raceGroup.remove(seg));
      this.roadSegments = [];
      this.roadTex = this._makeRoadTexture(this.env);
      const roadMat = new THREE.MeshStandardMaterial({
        map: this.roadTex,
        metalness: this.env.id === "neon" ? 0.55 : 0.12,
        roughness: this.env.id === "neon" ? 0.25 : 0.78
      });
      const railMat = new THREE.MeshStandardMaterial({
        color: this.env.id === "neon" ? 0x261847 : 0xbac2cc,
        metalness: 0.7,
        roughness: 0.3
      });

      for (let i = 0; i < VISIBLE_SEGS; i++) {
        const seg = new THREE.Group();
        const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, SEG_LENGTH + 0.4), roadMat);
        road.rotation.x = -Math.PI / 2;
        road.receiveShadow = true;
        seg.add(road);

        // Side shoulders
        const shMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(this.env.shoulderColor), roughness: 0.9 });
        [-1, 1].forEach((side) => {
          const sh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, SEG_LENGTH + 0.4), shMat);
          sh.rotation.x = -Math.PI / 2;
          sh.position.set(side * (ROAD_WIDTH / 2 + 2.1), -0.02, 0);
          seg.add(sh);

          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, SEG_LENGTH + 0.2), railMat);
          rail.position.set(side * (ROAD_WIDTH / 2 + 0.35), 0.36, 0);
          seg.add(rail);
        });

        seg.position.z = i * SEG_LENGTH - SEG_LENGTH;
        this.roadSegments.push(seg);
        this.raceGroup.add(seg);
      }
    }

    _populateEnvProps() {
      const THREE = this.THREE;
      while (this.propsGroup.children.length) {
        this.propsGroup.remove(this.propsGroup.children[0]);
      }

      const env = this.env;
      this.propItems = [];

      const count = 28;
      for (let i = 0; i < count; i++) {
        const z = i * 11.5 - 10;
        const side = i % 2 === 0 ? -1 : 1;

        if (env.id === "neon") {
          // Skyscraper tower
          const h = 16 + ((i * 19) % 34);
          const w = 6 + (i % 4) * 1.8;
          const bGroup = new THREE.Group();
          const bMat = new THREE.MeshStandardMaterial({
            color: 0x0f0c24,
            metalness: 0.65,
            roughness: 0.35
          });
          const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, 7), bMat);
          tower.position.y = h / 2;
          bGroup.add(tower);

          // Glowing pink / cyan edge strips
          const neonCol = i % 2 === 0 ? 0xff2e93 : 0x00f0ff;
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, h * 0.92, 0.32), new THREE.MeshBasicMaterial({ color: neonCol }));
          strip.position.set(-side * (w / 2 + 0.1), h / 2, 3.6);
          bGroup.add(strip);

          // Horizontal neon sign every 3rd building
          if (i % 3 === 0) {
            const bill = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 0.3), new THREE.MeshBasicMaterial({ color: neonCol }));
            bill.position.set(-side * (w / 2 + 0.6), 7.5 + (i % 5), 0);
            bGroup.add(bill);
          }

          // Street lamp on road edge
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.2, 6), new THREE.MeshStandardMaterial({ color: 0x26293d }));
          pole.position.set(-side * (ROAD_WIDTH / 2 + 1.2 - (ROAD_WIDTH / 2 + 5.8 + w / 2)), 3.1, 0);
          bGroup.position.set(side * (ROAD_WIDTH / 2 + 7.5 + w / 2), 0, z);
          this.propsGroup.add(bGroup);
          this.propItems.push({ obj: bGroup, baseZ: z, span: count * 11.5 });

          // Separate sleek street light close to curb
          const lamp = new THREE.Group();
          const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6, 6), new THREE.MeshBasicMaterial({ color: 0x2a2f4a }));
          lPole.position.y = 3;
          lamp.add(lPole);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0x3b3f5e }));
          arm.position.set(-side * 0.8, 6, 0);
          lamp.add(arm);
          const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.4), new THREE.MeshBasicMaterial({ color: neonCol }));
          bulb.position.set(-side * 1.45, 5.9, 0);
          lamp.add(bulb);
          lamp.position.set(side * (ROAD_WIDTH / 2 + 1.5), 0, z);
          this.propsGroup.add(lamp);
          this.propItems.push({ obj: lamp, baseZ: z, span: count * 11.5 });
        } else if (env.id === "mountain") {
          // Pine tree
          const tree = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.35, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }));
          trunk.position.y = 1.3;
          tree.add(trunk);
          [
            [2.4, 3.8, 3.6],
            [1.9, 3.2, 5.4],
            [1.3, 2.6, 7.0]
          ].forEach(([r, h, y]) => {
            const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x1d5e32 : 0x246b3b, roughness: 0.85 }));
            cone.position.y = y;
            cone.castShadow = true;
            tree.add(cone);
          });
          tree.position.set(side * (ROAD_WIDTH / 2 + 4.5 + (i % 5) * 2.2), 0, z);
          this.propsGroup.add(tree);
          this.propItems.push({ obj: tree, baseZ: z, span: count * 11.5 });

          // Snowy alpine peak further out
          if (i % 4 === 0) {
            const mtn = new THREE.Group();
            const mh = 34 + (i % 3) * 14;
            const mr = 22 + (i % 2) * 8;
            const rock = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), new THREE.MeshStandardMaterial({ color: 0x4b5c6e, roughness: 0.92 }));
            rock.position.y = mh / 2;
            mtn.add(rock);
            const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.44, mh * 0.42, 6), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.6 }));
            cap.position.y = mh * 0.8;
            mtn.add(cap);
            mtn.position.set(side * (ROAD_WIDTH / 2 + 42 + (i % 3) * 12), -2, z);
            this.propsGroup.add(mtn);
            this.propItems.push({ obj: mtn, baseZ: z, span: count * 11.5 });
          }
        } else {
          // Sunset Beach Coast — Palm Trees + Billboards
          const palm = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 7.6, 7), new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.9 }));
          trunk.position.y = 3.8;
          trunk.rotation.z = side * -0.14;
          palm.add(trunk);
          const leafMat = new THREE.MeshStandardMaterial({ color: 0x2b8a3e, roughness: 0.75 });
          for (let f = 0; f < 6; f++) {
            const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.8, 5), leafMat);
            leaf.position.set(side * 0.55, 7.4, 0);
            leaf.rotation.z = Math.PI / 2 - 0.3;
            leaf.rotation.y = (f * Math.PI * 2) / 6;
            palm.add(leaf);
          }
          palm.position.set(side * (ROAD_WIDTH / 2 + 3.8 + (i % 3) * 1.4), 0, z);
          this.propsGroup.add(palm);
          this.propItems.push({ obj: palm, baseZ: z, span: count * 11.5 });

          // Coastal highway billboard every 6th slot
          if (i % 6 === 0) {
            const bb = new THREE.Group();
            const pole = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.5, 0.45), new THREE.MeshStandardMaterial({ color: 0x3b3330 }));
            pole.position.y = 3.75;
            bb.add(pole);
            const board = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, 0.3), new THREE.MeshBasicMaterial({ color: i % 12 === 0 ? 0xff7b00 : 0x00d4ff }));
            board.position.y = 7.6;
            bb.add(board);
            bb.position.set(side * (ROAD_WIDTH / 2 + 8.5), 0, z);
            this.propsGroup.add(bb);
            this.propItems.push({ obj: bb, baseZ: z, span: count * 11.5 });
          }
        }
      }
    }

    setEnvironment(envDef) {
      this.env = envDef;
      if (this.mode === "race") {
        this._applyEnvLighting();
        this._buildRoadSegments();
        this._populateEnvProps();
      }
    }

    _applyEnvLighting() {
      const THREE = this.THREE;
      const env = this.env;
      this.scene.fog = new THREE.Fog(new THREE.Color(env.fogColor), env.fogNear, env.fogFar);
      this.scene.background = new THREE.Color(env.skyMid);
      if (this.skyMat.map) this.skyMat.map.dispose();
      this.skyMat.map = this._makeSkyTexture(env);
      this.skyMat.needsUpdate = true;

      this.sunDisc.material.color.set(env.sunColor);
      this.sunDisc.position.set(env.id === "sunset" ? -18 : 22, env.id === "mountain" ? 86 : 36, 225);
      this.groundMat.color.set(env.groundColor);

      this.hemiLight.color.set(env.hemiSky);
      this.hemiLight.groundColor.set(env.hemiGround);
      this.hemiLight.intensity = env.ambientIntensity;
      this.dirLight.color.set(env.dirColor);
      this.dirLight.intensity = env.dirIntensity;
      this.rimLight.intensity = env.id === "neon" ? 2.0 : 0.4;
      this.cyanLight.intensity = env.id === "neon" ? 1.8 : 0.3;
    }

    setShowroomCar(carDef) {
      this.carDef = carDef;
      while (this.showroomCarPivot.children.length) {
        this.showroomCarPivot.remove(this.showroomCarPivot.children[0]);
      }
      const car = window.CarBuilder3D.buildSportsCar(carDef, { headlightBeams: false });
      car.position.set(0, 0, 0);
      this.showroomCarPivot.add(car);
      if (this.turntableRing) {
        this.turntableRing.material.color.set(carDef.secondaryColor || "#ff6a00");
      }
    }

    setMode(mode, carDef, envDef) {
      this.mode = mode;
      if (carDef) this.carDef = carDef;
      if (envDef) this.env = envDef;

      if (mode === "menu" || mode === "garage") {
        this.showroomGroup.visible = true;
        this.raceGroup.visible = false;
        this.scene.background = new this.THREE.Color(0x070b14);
        this.scene.fog = new this.THREE.Fog(0x070b14, 10, 34);
        this.hemiLight.color.set(0xb8d4ff);
        this.hemiLight.groundColor.set(0x16101c);
        this.hemiLight.intensity = 0.95;
        this.dirLight.color.set(0xffffff);
        this.dirLight.intensity = 1.65;
        this.rimLight.intensity = 2.4;
        this.cyanLight.intensity = 2.0;
        this.setShowroomCar(this.carDef);
      } else {
        this.showroomGroup.visible = false;
        this.raceGroup.visible = true;
        this._applyEnvLighting();
        this._buildRoadSegments();
        this._populateEnvProps();
        this._resetRaceEntities();
      }
    }

    _resetRaceEntities() {
      while (this.entityGroup.children.length) {
        this.entityGroup.remove(this.entityGroup.children[0]);
      }
      this.playerCar = window.CarBuilder3D.buildSportsCar(this.carDef, { headlightBeams: true });
      this.entityGroup.add(this.playerCar);

      this.aiMeshes = [];
      this.trafficMeshes = [];
      this.coinMeshes = [];
    }

    syncRaceState(state, dt) {
      this.time += dt;
      if (this.mode !== "race" || !this.playerCar) return;
      const THREE = this.THREE;

      const playerX = state.playerX;
      const playerZ = state.playerZ;
      const curveOffset = Math.sin(playerZ * 0.0045) * 2.2;

      // Update player car transform & tilt
      this.playerCar.position.set(playerX, 0, 0);
      this.playerCar.rotation.y = -state.steerVisual * 0.14;
      this.playerCar.rotation.z = state.steerVisual * 0.055;

      // Spin player wheels & nitro flame flicker
      const wSpin = state.speedMs * dt * 2.8;
      this.playerCar.userData.wheels.forEach((w) => {
        w.rotation.x += wSpin;
      });
      this.playerCar.userData.nitroFlames.forEach((f, idx) => {
        f.visible = state.isNitro;
        if (state.isNitro) {
          const pulse = 0.85 + Math.sin(this.time * 42 + idx * 1.9) * 0.25;
          f.scale.set(1 + Math.random() * 0.15, 1 + Math.random() * 0.15, pulse * 1.35);
        }
      });
      this.playerCar.userData.taillights.forEach((m) => {
        m.color.set(state.isBraking ? 0xff4455 : 0xcc1128);
      });

      // Scroll road segments & gentle curve visual
      const scrollZ = playerZ % SEG_LENGTH;
      this.roadSegments.forEach((seg, i) => {
        const zLocal = i * SEG_LENGTH - SEG_LENGTH - scrollZ;
        seg.position.z = zLocal;
        const bend = Math.pow(Math.max(0, zLocal / 160), 2) * curveOffset * 14;
        seg.position.x = bend;
      });

      // Scroll environment props
      if (this.propItems) {
        this.propItems.forEach((p) => {
          let relZ = (p.baseZ - playerZ) % p.span;
          if (relZ < -32) relZ += p.span;
          const bend = Math.pow(Math.max(0, relZ / 160), 2) * curveOffset * 14;
          p.obj.position.z = relZ;
          p.obj.position.x = (p.obj.userData.origX != null ? p.obj.userData.origX : (p.obj.userData.origX = p.obj.position.x)) + bend;
        });
      }

      // Finish line gantry
      const finishRelZ = state.raceDistance - playerZ;
      if (finishRelZ < 220 && finishRelZ > -30) {
        this.finishGantry.visible = true;
        this.finishGantry.position.set(Math.pow(Math.max(0, finishRelZ / 160), 2) * curveOffset * 14, 0, finishRelZ);
      } else {
        this.finishGantry.visible = false;
      }

      // AI Opponent Cars
      while (this.aiMeshes.length < state.aiCars.length) {
        const def = state.aiCars[this.aiMeshes.length].carDef;
        const m = window.CarBuilder3D.buildSportsCar(def, { headlightBeams: this.env.id === "neon" });
        this.entityGroup.add(m);
        this.aiMeshes.push(m);
      }
      state.aiCars.forEach((ai, i) => {
        const m = this.aiMeshes[i];
        const relZ = ai.z - playerZ;
        m.visible = relZ > -22 && relZ < 220;
        if (m.visible) {
          const bend = Math.pow(Math.max(0, relZ / 160), 2) * curveOffset * 14;
          m.position.set(ai.x + bend, 0, relZ);
          m.rotation.y = -(ai.vx || 0) * 0.04;
          m.userData.wheels.forEach((w) => (w.rotation.x += ai.speedMs * dt * 2.5));
          m.userData.nitroFlames.forEach((f) => (f.visible = ai.nitroActive));
        }
      });

      // Traffic Vehicles
      while (this.trafficMeshes.length < state.traffic.length) {
        const t = state.traffic[this.trafficMeshes.length];
        const m = window.CarBuilder3D.buildTrafficCar(t.color, t.isVan);
        this.entityGroup.add(m);
        this.trafficMeshes.push(m);
      }
      state.traffic.forEach((t, i) => {
        const m = this.trafficMeshes[i];
        const relZ = t.z - playerZ;
        m.visible = relZ > -20 && relZ < 220;
        if (m.visible) {
          const bend = Math.pow(Math.max(0, relZ / 160), 2) * curveOffset * 14;
          m.position.set(t.x + bend, 0, relZ);
        }
      });

      // Spinning Coins
      while (this.coinMeshes.length < state.coins.length) {
        const coin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.62, 0.16, 16),
          new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.9, roughness: 0.15, emissive: 0xffaa00, emissiveIntensity: 0.35 })
        );
        coin.rotation.x = Math.PI / 2;
        this.entityGroup.add(coin);
        this.coinMeshes.push(coin);
      }
      state.coins.forEach((c, i) => {
        const m = this.coinMeshes[i];
        const relZ = c.z - playerZ;
        m.visible = !c.collected && relZ > -10 && relZ < 200;
        if (m.visible) {
          const bend = Math.pow(Math.max(0, relZ / 160), 2) * curveOffset * 14;
          m.position.set(c.x + bend, 1.0 + Math.sin(this.time * 4 + i) * 0.22, relZ);
          m.rotation.z = this.time * 3.8 + i;
        }
      });

      // Dynamic camera FOV widening during Nitro + screen shake on collision
      const targetFov = 56 + (state.speedRatio || 0) * 14 + (state.isNitro ? 14 : 0);
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 8);
      this.camera.updateProjectionMatrix();

      if (state.shake > this.shakeMag) this.shakeMag = state.shake;
      this.shakeMag = Math.max(0, this.shakeMag - dt * 2.4);
      const sx = (Math.random() - 0.5) * this.shakeMag * 0.9;
      const sy = (Math.random() - 0.5) * this.shakeMag * 0.6;

      this.camera.position.set(playerX * 0.72 + sx, 3.65 + sy, -8.4 - (state.isNitro ? 0.65 : 0));
      this.camera.lookAt(playerX * 0.45, 1.25, 22);
    }

    render(dt) {
      this.time += dt;
      if (this.mode === "menu" || this.mode === "garage") {
        if (!this.isDragging) {
          this.yawAngle += (this.mode === "garage" ? 0.42 : 0.24) * dt + this.dragYawVel * dt;
          this.dragYawVel *= 0.92;
        }
        this.showroomCarPivot.rotation.y = this.yawAngle;

        const isPortrait = window.innerHeight > window.innerWidth;
        if (this.mode === "menu") {
          this.camera.fov = isPortrait ? 48 : 42;
          this.camera.position.set(0.4, isPortrait ? 2.55 : 2.1, isPortrait ? 9.6 : 7.6);
          this.camera.lookAt(0, 0.75, 0);
        } else {
          this.camera.fov = isPortrait ? 46 : 40;
          this.camera.position.set(isPortrait ? 0 : -0.7, isPortrait ? 2.4 : 2.05, isPortrait ? 9.2 : 7.2);
          this.camera.lookAt(isPortrait ? 0 : -0.35, 0.72, 0);
        }
        this.camera.updateProjectionMatrix();
      }
      this.renderer.render(this.scene, this.camera);
    }

    _bindDrag() {
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.mode === "race") return;
        this.isDragging = true;
        this.lastDragX = e.clientX;
      });
      window.addEventListener("pointermove", (e) => {
        if (!this.isDragging || this.mode === "race") return;
        const dx = e.clientX - this.lastDragX;
        this.lastDragX = e.clientX;
        this.yawAngle += dx * 0.011;
        this.dragYawVel = dx * 0.14;
      });
      window.addEventListener("pointerup", () => {
        this.isDragging = false;
      });
    }

    resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
    }
  }

  window.ThreeEngine = ThreeEngine;
  window.RACE_LANE_X = LANE_X;
  window.RACE_ROAD_WIDTH = ROAD_WIDTH;
})();
