/* Apex Drive Car — Bright Daylight Three.js Engine (Showroom + 4 Daytime Terrains + Splash Particles) */
(function () {
  "use strict";

  const ROAD_WIDTH = 17.5;
  const SEG_LENGTH = 26;
  const VISIBLE_SEGS = 15;

  class ThreeEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.THREE = window.THREE;
      this.mode = "menu";
      this.env = window.GameData.Store.getSelectedEnv();
      this.carDef = window.GameData.Store.getSelectedCar();
      this.yawAngle = 0.52;
      this.dragYawVel = 0;
      this.isDragging = false;
      this.lastDragX = 0;
      this.shakeMag = 0;
      this.time = 0;
      this.particles = [];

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
      this.renderer.toneMappingExposure = 1.08;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / Math.max(1, window.innerHeight), 0.2, 460);

      this.hemiLight = new THREE.HemisphereLight(0xcbe9ff, 0x476938, 0.95);
      this.scene.add(this.hemiLight);

      this.dirLight = new THREE.DirectionalLight(0xfff6dd, 1.85);
      this.dirLight.position.set(22, 34, 24);
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.width = 1024;
      this.dirLight.shadow.mapSize.height = 1024;
      this.dirLight.shadow.camera.near = 2;
      this.dirLight.shadow.camera.far = 110;
      const d = 24;
      this.dirLight.shadow.camera.left = -d;
      this.dirLight.shadow.camera.right = d;
      this.dirLight.shadow.camera.top = d;
      this.dirLight.shadow.camera.bottom = -d;
      this.scene.add(this.dirLight);

      this.fillLight = new THREE.DirectionalLight(0x90d5ff, 0.55);
      this.fillLight.position.set(-16, 12, -14);
      this.scene.add(this.fillLight);

      this.resize();
    }

    _initShowroom() {
      const THREE = this.THREE;
      this.showroomGroup = new THREE.Group();

      // Pure white infinity studio dome (#ffffff to soft #eef2f7 studio sweep)
      const sCanvas = document.createElement("canvas");
      sCanvas.width = 64;
      sCanvas.height = 256;
      const sc = sCanvas.getContext("2d");
      const sg = sc.createLinearGradient(0, 0, 0, 256);
      sg.addColorStop(0.0, "#eef2f7");
      sg.addColorStop(0.48, "#f8fafc");
      sg.addColorStop(0.72, "#ffffff");
      sg.addColorStop(1.0, "#e9edf3");
      sc.fillStyle = sg;
      sc.fillRect(0, 0, 64, 256);
      const skyTex = new THREE.CanvasTexture(sCanvas);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(52, 24, 16),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
      );
      this.showroomGroup.add(dome);

      // Subtle glossy pure white studio floor with soft shadow capture
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(42, 64),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          metalness: 0.08,
          roughness: 0.28
        })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      this.showroomGroup.add(floor);

      // Ultra-minimal thin circular floor reflection ring (no dark pillars or clutter)
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.25, 0.022, 8, 80),
        new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.72 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.015;
      this.showroomGroup.add(ring);
      this.turntableRing = ring;

      // Soft studio floor outer halo ring for subtle automotive showroom depth
      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(2.65, 3.22, 64),
        new THREE.MeshBasicMaterial({ color: 0xf1f5f9, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.006;
      this.showroomGroup.add(innerRing);

      // Overhead softbox light panel glow reflection cue
      const softbox = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 7),
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
      );
      softbox.rotation.x = Math.PI / 2;
      softbox.position.set(0, 7.6, 0);
      this.showroomGroup.add(softbox);

      this.showroomCarPivot = new THREE.Group();
      this.showroomCarPivot.position.y = 0.02;
      this.showroomGroup.add(this.showroomCarPivot);

      this.setShowroomCar(this.carDef);
      this.scene.add(this.showroomGroup);
    }

    _initRaceWorld() {
      const THREE = this.THREE;
      this.raceGroup = new THREE.Group();
      this.raceGroup.visible = false;

      // Sky dome
      this.skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false });
      this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(320, 24, 16), this.skyMat);
      this.raceGroup.add(this.skyMesh);

      // Sun disc
      this.sunDisc = new THREE.Mesh(
        new THREE.CircleGeometry(24, 32),
        new THREE.MeshBasicMaterial({ color: 0xfff8db, fog: false })
      );
      this.sunDisc.position.set(-28, 86, 250);
      this.raceGroup.add(this.sunDisc);

      // Wide ground plane
      this.groundMat = new THREE.MeshStandardMaterial({ color: 0x3c7a42, roughness: 0.85, metalness: 0.08 });
      this.groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(580, 680), this.groundMat);
      this.groundPlane.rotation.x = -Math.PI / 2;
      this.groundPlane.position.set(0, -0.09, 175);
      this.groundPlane.receiveShadow = true;
      this.raceGroup.add(this.groundPlane);

      // Beach ocean strip (shown on beach coast only)
      this.oceanPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(240, 680),
        new THREE.MeshStandardMaterial({ color: 0x0ea5d0, metalness: 0.55, roughness: 0.18 })
      );
      this.oceanPlane.rotation.x = -Math.PI / 2;
      this.oceanPlane.position.set(132, -0.04, 175);
      this.oceanPlane.visible = false;
      this.raceGroup.add(this.oceanPlane);

      // River translucent shimmering water sheet (shown on river crossing only)
      this.riverWaterPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(ROAD_WIDTH + 3.8, 380),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          metalness: 0.65,
          roughness: 0.12,
          transparent: true,
          opacity: 0.52
        })
      );
      this.riverWaterPlane.rotation.x = -Math.PI / 2;
      this.riverWaterPlane.position.set(0, 0.05, 160);
      this.riverWaterPlane.visible = false;
      this.raceGroup.add(this.riverWaterPlane);

      this.roadSegments = [];
      this.propsGroup = new THREE.Group();
      this.raceGroup.add(this.propsGroup);

      this.finishGantry = this._buildFinishGantry();
      this.finishGantry.visible = false;
      this.raceGroup.add(this.finishGantry);

      this.playerCar = null;
      this.aiMeshes = [];
      this.trafficMeshes = [];
      this.coinMeshes = [];

      this.entityGroup = new THREE.Group();
      this.raceGroup.add(this.entityGroup);

      // Mud & water splash particles pool
      this.particleGroup = new THREE.Group();
      this.raceGroup.add(this.particleGroup);
      const pGeo = new THREE.SphereGeometry(0.18, 6, 6);
      for (let i = 0; i < 36; i++) {
        const pm = new THREE.Mesh(
          pGeo,
          new THREE.MeshBasicMaterial({ color: 0xb8f2ff, transparent: true, opacity: 0.85 })
        );
        pm.visible = false;
        this.particleGroup.add(pm);
        this.particles.push({ mesh: pm, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.45 });
      }

      this.scene.add(this.raceGroup);
      this._buildRoadSegments();
    }

    _buildFinishGantry() {
      const THREE = this.THREE;
      const g = new THREE.Group();
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.35 });
      [-ROAD_WIDTH / 2 - 0.9, ROAD_WIDTH / 2 + 0.9].forEach((x) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.95, 8.6, 0.95), pillarMat);
        p.position.set(x, 4.3, 0);
        g.add(p);
      });

      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 128;
      const ctx = c.getContext("2d");
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? "#ffffff" : "#111827";
          ctx.fillRect(x * 32, y * 32, 32, 32);
        }
      }
      ctx.fillStyle = "rgba(255,106,0,0.95)";
      ctx.fillRect(140, 34, 232, 60);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 40px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("FINISH", 256, 65);

      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD_WIDTH + 2.8, 2.3, 0.42),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })
      );
      banner.position.set(0, 7.5, 0);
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
      grd.addColorStop(0.42, env.skyMid);
      grd.addColorStop(0.64, env.skyBottom);
      grd.addColorStop(1.0, env.groundColor);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, 64, 256);

      // Soft daylight puffy cloud wisps
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(0, 96, 64, 14);
      ctx.fillRect(0, 122, 64, 10);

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

      if (env.surface === "mud") {
        // Tire ruts & dark wet mud patches
        ctx.fillStyle = "#4d321c";
        ctx.fillRect(72, 0, 60, 512);
        ctx.fillRect(198, 0, 60, 512);
        ctx.fillRect(326, 0, 60, 512);
        for (let i = 0; i < 60; i++) {
          ctx.fillStyle = i % 3 === 0 ? "rgba(46,28,14,0.45)" : "rgba(150,110,72,0.22)";
          ctx.beginPath();
          ctx.ellipse(Math.random() * 512, Math.random() * 512, 12 + Math.random() * 24, 18 + Math.random() * 32, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (env.surface === "river") {
        // Riverbed pebbles & sparkling current ripples
        for (let i = 0; i < 220; i++) {
          ctx.fillStyle = i % 2 === 0 ? "rgba(110,122,126,0.42)" : "rgba(190,242,255,0.28)";
          ctx.beginPath();
          ctx.ellipse(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 14, 4 + Math.random() * 10, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        for (let i = 0; i < 24; i++) {
          ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 46);
        }
      } else {
        // Crisp asphalt grain + highway lines
        for (let i = 0; i < 1400; i++) {
          ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)";
          ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 7);
        }
        ctx.fillStyle = env.accentColor;
        ctx.fillRect(10, 0, 14, 512);
        ctx.fillRect(488, 0, 14, 512);

        ctx.fillStyle = env.stripeColor;
        [134, 252, 370].forEach((lx) => {
          ctx.fillRect(lx, 24, 9, 178);
          ctx.fillRect(lx, 280, 9, 178);
        });
      }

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
        metalness: this.env.surface === "river" ? 0.35 : 0.1,
        roughness: this.env.surface === "mud" ? 0.92 : 0.68
      });
      const railMat = new THREE.MeshStandardMaterial({
        color: this.env.surface === "mud" ? 0x6b4c30 : this.env.surface === "river" ? 0x7b807d : 0xdbe3ec,
        metalness: this.env.surface === "asphalt" ? 0.65 : 0.1,
        roughness: 0.42
      });
      const shMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(this.env.shoulderColor),
        roughness: 0.92
      });

      for (let i = 0; i < VISIBLE_SEGS; i++) {
        const seg = new THREE.Group();
        const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, SEG_LENGTH + 0.4), roadMat);
        road.rotation.x = -Math.PI / 2;
        road.receiveShadow = true;
        seg.add(road);

        [-1, 1].forEach((side) => {
          const sh = new THREE.Mesh(new THREE.PlaneGeometry(6.5, SEG_LENGTH + 0.4), shMat);
          sh.rotation.x = -Math.PI / 2;
          sh.position.set(side * (ROAD_WIDTH / 2 + 3.25), -0.02, 0);
          seg.add(sh);

          if (this.env.surface === "asphalt") {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, SEG_LENGTH + 0.2), railMat);
            rail.position.set(side * (ROAD_WIDTH / 2 + 0.35), 0.36, 0);
            seg.add(rail);
          } else {
            // Rocky bank stones for mud & river trails
            for (let s = 0; s < 3; s++) {
              const rock = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.55 + (s % 2) * 0.35, 0),
                railMat
              );
              rock.position.set(side * (ROAD_WIDTH / 2 + 1.0 + s * 0.4), 0.22, (s - 1) * 7.5);
              seg.add(rock);
            }
          }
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

        if (env.id === "mountain") {
          const tree = this._buildPineTree(i % 2 === 0 ? 0x1e6b35 : 0x267a3f);
          tree.position.set(side * (ROAD_WIDTH / 2 + 4.8 + (i % 4) * 2.2), 0, z);
          this.propsGroup.add(tree);
          this.propItems.push({ obj: tree, baseZ: z, span: count * 11.5 });

          if (i % 4 === 0) {
            const mtn = new THREE.Group();
            const mh = 36 + (i % 3) * 14;
            const mr = 24 + (i % 2) * 8;
            const rock = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), new THREE.MeshStandardMaterial({ color: 0x5c7288, roughness: 0.9 }));
            rock.position.y = mh / 2;
            mtn.add(rock);
            const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.45, mh * 0.42, 6), new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.55 }));
            cap.position.y = mh * 0.8;
            mtn.add(cap);
            mtn.position.set(side * (ROAD_WIDTH / 2 + 42 + (i % 3) * 12), -2, z);
            this.propsGroup.add(mtn);
            this.propItems.push({ obj: mtn, baseZ: z, span: count * 11.5 });
          }
        } else if (env.id === "beach") {
          // Palm tree on both sides (keep ocean side open further out)
          const palm = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 7.8, 7), new THREE.MeshStandardMaterial({ color: 0x8d633a, roughness: 0.9 }));
          trunk.position.y = 3.9;
          trunk.rotation.z = side * -0.14;
          palm.add(trunk);
          const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f9e44, roughness: 0.7 });
          for (let f = 0; f < 6; f++) {
            const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.58, 4.0, 5), leafMat);
            leaf.position.set(side * 0.55, 7.5, 0);
            leaf.rotation.z = Math.PI / 2 - 0.32;
            leaf.rotation.y = (f * Math.PI * 2) / 6;
            palm.add(leaf);
          }
          palm.position.set(side * (ROAD_WIDTH / 2 + 4.2 + (side > 0 ? 0.5 : (i % 3) * 2.2)), 0, z);
          this.propsGroup.add(palm);
          this.propItems.push({ obj: palm, baseZ: z, span: count * 11.5 });
        } else if (env.id === "mud") {
          // Dense forest pines + boulders
          const tree = this._buildPineTree(i % 2 === 0 ? 0x2b5922 : 0x3b6e28);
          tree.position.set(side * (ROAD_WIDTH / 2 + 4.2 + (i % 4) * 2.0), 0, z);
          this.propsGroup.add(tree);
          this.propItems.push({ obj: tree, baseZ: z, span: count * 11.5 });

          if (i % 3 === 0) {
            const boulder = new THREE.Mesh(
              new THREE.DodecahedronGeometry(1.4 + (i % 2) * 0.8, 0),
              new THREE.MeshStandardMaterial({ color: 0x6f685f, roughness: 0.95 })
            );
            boulder.position.set(side * (ROAD_WIDTH / 2 + 3.2), 0.7, z + 4);
            boulder.castShadow = true;
            this.propsGroup.add(boulder);
            this.propItems.push({ obj: boulder, baseZ: z + 4, span: count * 11.5 });
          }
        } else {
          // River Crossing — lush riverside broadleaf/pine trees + mossy river rocks
          const tree = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 3.6, 6), new THREE.MeshStandardMaterial({ color: 0x664229, roughness: 0.9 }));
          trunk.position.y = 1.8;
          tree.add(trunk);
          const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 1), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x2e8540 : 0x3c9d4e, roughness: 0.8 }));
          crown.position.y = 4.6;
          crown.castShadow = true;
          tree.add(crown);
          tree.position.set(side * (ROAD_WIDTH / 2 + 5.2 + (i % 4) * 2.0), 0, z);
          this.propsGroup.add(tree);
          this.propItems.push({ obj: tree, baseZ: z, span: count * 11.5 });

          const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(1.1 + (i % 3) * 0.35, 0),
            new THREE.MeshStandardMaterial({ color: 0x768282, roughness: 0.65 })
          );
          rock.position.set(side * (ROAD_WIDTH / 2 + 2.2), 0.35, z);
          this.propsGroup.add(rock);
          this.propItems.push({ obj: rock, baseZ: z, span: count * 11.5 });
        }
      }
    }

    _buildPineTree(hexColor) {
      const THREE = this.THREE;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 2.8, 6), new THREE.MeshStandardMaterial({ color: 0x633f24, roughness: 0.9 }));
      trunk.position.y = 1.4;
      tree.add(trunk);
      [
        [2.5, 4.0, 3.7],
        [2.0, 3.4, 5.5],
        [1.35, 2.7, 7.2]
      ].forEach(([r, h, y]) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.85 }));
        cone.position.y = y;
        cone.castShadow = true;
        tree.add(cone);
      });
      return tree;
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
      this.sunDisc.position.set(env.id === "beach" ? -42 : 34, 88, 250);
      this.groundMat.color.set(env.groundColor);
      this.oceanPlane.visible = env.id === "beach";
      this.riverWaterPlane.visible = env.id === "river";

      this.hemiLight.color.set(env.hemiSky);
      this.hemiLight.groundColor.set(env.hemiGround);
      this.hemiLight.intensity = env.ambientIntensity;
      this.dirLight.color.set(env.dirColor);
      this.dirLight.intensity = env.dirIntensity;
      this.fillLight.intensity = 0.6;
    }

    setShowroomCar(carDef) {
      this.carDef = carDef;
      while (this.showroomCarPivot.children.length) {
        this.showroomCarPivot.remove(this.showroomCarPivot.children[0]);
      }
      const car = window.CarBuilder3D.buildSportsCar(carDef, { isStudio: true, allowGlb: true });
      car.position.set(0, 0, 0);
      this.showroomCarPivot.add(car);
      this.showroomCarMesh = car;
      if (this.turntableRing) {
        this.turntableRing.material.color.set(carDef.id && carDef.color && carDef.color.toLowerCase() !== "#f0f4ff" && carDef.color.toLowerCase() !== "#f5f7fa" ? carDef.color : "#cbd5e1");
      }
    }

    repaintShowroomCar(paintDef) {
      if (!this.showroomCarMesh || !this.showroomCarMesh.userData.bodyMat) return;
      const m = this.showroomCarMesh.userData.bodyMat;
      m.color.set(paintDef.hex);
      m.metalness = paintDef.metalness;
      m.roughness = paintDef.roughness;
      m.needsUpdate = true;
      if (this.turntableRing) {
        const isWhite = paintDef.id === "white";
        this.turntableRing.material.color.set(isWhite ? "#cbd5e1" : paintDef.hex);
      }
    }

    setMode(mode, carDef, envDef) {
      this.mode = mode;
      if (carDef) this.carDef = carDef;
      if (envDef) this.env = envDef;

      if (mode === "menu" || mode === "garage") {
        this.showroomGroup.visible = true;
        this.raceGroup.visible = false;
        this.scene.background = new this.THREE.Color(0xf5f7fa);
        this.scene.fog = new this.THREE.Fog(0xf5f7fa, 24, 62);
        this.hemiLight.color.set(0xffffff);
        this.hemiLight.groundColor.set(0xdbe2ec);
        this.hemiLight.intensity = 1.25;
        this.dirLight.color.set(0xffffff);
        this.dirLight.position.set(10, 22, 16);
        this.dirLight.intensity = 1.45;
        this.fillLight.color.set(0xe2e8f0);
        this.fillLight.intensity = 0.95;
        this.setShowroomCar(this.carDef);
      } else {
        this.showroomGroup.visible = false;
        this.raceGroup.visible = true;
        this.dirLight.position.set(22, 34, 24);
        this.fillLight.color.set(0x90d5ff);
        this._applyEnvLighting();
        this._buildRoadSegments();
        this._populateEnvProps();
        this._resetRaceEntities();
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

    _resetRaceEntities() {
      while (this.entityGroup.children.length) {
        this.entityGroup.remove(this.entityGroup.children[0]);
      }
      this.playerCar = window.CarBuilder3D.buildSportsCar(this.carDef, { isStudio: false, allowGlb: true });
      this.entityGroup.add(this.playerCar);
      this.aiMeshes = [];
      this.trafficMeshes = [];
      this.coinMeshes = [];
      this.particles.forEach((p) => {
        p.life = 0;
        p.mesh.visible = false;
      });
    }

    _updateSplashParticles(state, dt) {
      const splashHex = this.env.splashColor;
      if (!splashHex) {
        this.particles.forEach((p) => (p.mesh.visible = false));
        return;
      }
      const isRiver = this.env.surface === "river";
      const speedFactor = Math.max(0, state.speedRatio || 0);

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (p.life <= 0) {
          if (speedFactor > 0.25 && Math.random() < (isRiver ? 0.52 : 0.44)) {
            const side = i % 2 === 0 ? -1.05 : 1.05;
            p.mesh.material.color.set(splashHex);
            p.mesh.material.opacity = isRiver ? 0.78 : 0.9;
            p.mesh.position.set(-state.playerX + side + (Math.random() - 0.5) * 0.35, 0.24, -1.65);
            p.vx = side * (1.8 + Math.random() * 2.2);
            p.vy = (isRiver ? 3.8 : 2.6) + Math.random() * 2.8 * speedFactor;
            p.vz = -4.0 - Math.random() * 6.0;
            p.maxLife = isRiver ? 0.46 : 0.52;
            p.life = p.maxLife;
            p.mesh.visible = true;
          }
        } else {
          p.life -= dt;
          if (p.life <= 0) {
            p.mesh.visible = false;
          } else {
            p.vy -= 11.5 * dt;
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
            p.mesh.position.z += p.vz * dt;
            const s = 0.7 + (1 - p.life / p.maxLife) * (isRiver ? 1.8 : 1.25);
            p.mesh.scale.set(s, s, s);
            p.mesh.material.opacity = (p.life / p.maxLife) * (isRiver ? 0.8 : 0.9);
          }
        }
      }
    }

    syncRaceState(state, dt) {
      this.time += dt;
      if (this.mode !== "race" || !this.playerCar) return;

      // Three.js camera sits at -Z looking along +Z: world +X is SCREEN LEFT, world -X is SCREEN RIGHT.
      // Negating logical X keeps LEFT (<) moving left and RIGHT (>) moving right across all views.
      const playerX = state.playerX;
      const worldPlayerX = -playerX;
      const playerZ = state.playerZ;
      const curveOffset = Math.sin(playerZ * 0.0042) * 2.0;

      // Subtle off-road suspension bump bounce on mud / river
      const bumpY = this.env.bumpFactor > 0
        ? Math.sin(playerZ * 0.85) * 0.075 * this.env.bumpFactor * Math.min(1, state.speedRatio)
        : 0;

      this.playerCar.position.set(worldPlayerX, bumpY, 0);
      this.playerCar.rotation.y = -state.steerVisual * 0.14;
      this.playerCar.rotation.z = state.steerVisual * 0.05 + bumpY * 0.3;

      const wSpin = state.speedMs * dt * 2.8;
      this.playerCar.userData.wheels.forEach((w) => (w.rotation.x += wSpin));
      this.playerCar.userData.nitroFlames.forEach((f, idx) => {
        f.visible = state.isNitro;
        if (state.isNitro) {
          const pulse = 0.86 + Math.sin(this.time * 42 + idx * 1.9) * 0.25;
          f.scale.set(1 + Math.random() * 0.15, 1 + Math.random() * 0.15, pulse * 1.35);
        }
      });
      this.playerCar.userData.taillights.forEach((m) => {
        m.color.set(state.isBraking ? 0xff4455 : 0xcc1128);
      });

      this._updateSplashParticles(state, dt);

      if (this.riverWaterPlane.visible) {
        this.riverWaterPlane.position.y = 0.06 + Math.sin(this.time * 4.5) * 0.025;
      }

      const scrollZ = playerZ % SEG_LENGTH;
      this.roadSegments.forEach((seg, i) => {
        const zLocal = i * SEG_LENGTH - SEG_LENGTH - scrollZ;
        seg.position.z = zLocal;
        seg.position.x = Math.pow(Math.max(0, zLocal / 160), 2) * curveOffset * 14;
      });

      if (this.propItems) {
        this.propItems.forEach((p) => {
          let relZ = (p.baseZ - playerZ) % p.span;
          if (relZ < -32) relZ += p.span;
          const bend = Math.pow(Math.max(0, relZ / 160), 2) * curveOffset * 14;
          p.obj.position.z = relZ;
          p.obj.position.x = (p.obj.userData.origX != null ? p.obj.userData.origX : (p.obj.userData.origX = p.obj.position.x)) + bend;
        });
      }

      const finishRelZ = state.raceDistance - playerZ;
      if (finishRelZ < 240 && finishRelZ > -30) {
        this.finishGantry.visible = true;
        this.finishGantry.position.set(Math.pow(Math.max(0, finishRelZ / 160), 2) * curveOffset * 14, 0, finishRelZ);
      } else {
        this.finishGantry.visible = false;
      }

      while (this.aiMeshes.length < state.aiCars.length) {
        const m = window.CarBuilder3D.buildSportsCar(state.aiCars[this.aiMeshes.length].carDef, { isStudio: false, allowGlb: false });
        this.entityGroup.add(m);
        this.aiMeshes.push(m);
      }
      state.aiCars.forEach((ai, i) => {
        const m = this.aiMeshes[i];
        const relZ = ai.z - playerZ;
        m.visible = relZ > -22 && relZ < 230;
        if (m.visible) {
          const bend = Math.pow(Math.max(0, relZ / 160), 2) * curveOffset * 14;
          m.position.set(-ai.x + bend, 0, relZ);
          m.rotation.y = -(ai.vx || 0) * 0.04;
          m.userData.wheels.forEach((w) => (w.rotation.x += ai.speedMs * dt * 2.5));
          m.userData.nitroFlames.forEach((f) => (f.visible = ai.nitroActive));
        }
      });

      while (this.trafficMeshes.length < state.traffic.length) {
        const t = state.traffic[this.trafficMeshes.length];
        const m = window.CarBuilder3D.buildTrafficCar(t.color, t.isVan);
        this.entityGroup.add(m);
        this.trafficMeshes.push(m);
      }
      state.traffic.forEach((t, i) => {
        const m = this.trafficMeshes[i];
        const relZ = t.z - playerZ;
        m.visible = relZ > -20 && relZ < 230;
        if (m.visible) {
          const bend = Math.pow(Math.max(0, relZ / 160), 2) * curveOffset * 14;
          m.position.set(-t.x + bend, 0, relZ);
        }
      });

      while (this.coinMeshes.length < state.coins.length) {
        const coin = new this.THREE.Mesh(
          new this.THREE.CylinderGeometry(0.62, 0.62, 0.16, 16),
          new this.THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.9, roughness: 0.15, emissive: 0xffaa00, emissiveIntensity: 0.3 })
        );
        coin.rotation.x = Math.PI / 2;
        this.entityGroup.add(coin);
        this.coinMeshes.push(coin);
      }
      state.coins.forEach((c, i) => {
        const m = this.coinMeshes[i];
        const relZ = c.z - playerZ;
        m.visible = !c.collected && relZ > -10 && relZ < 210;
        if (m.visible) {
          const bend = Math.pow(Math.max(0, relZ / 160), 2) * curveOffset * 14;
          m.position.set(-c.x + bend, 1.0 + Math.sin(this.time * 4 + i) * 0.22, relZ);
          m.rotation.z = this.time * 3.8 + i;
        }
      });

      // Wide cinematic landscape FOV warp during Nitro
      const isWide = window.innerWidth >= window.innerHeight;
      const baseFov = isWide ? 54 : 62;
      const targetFov = baseFov + (state.speedRatio || 0) * 12 + (state.isNitro ? 14 : 0);
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 8);
      this.camera.updateProjectionMatrix();

      if (state.shake > this.shakeMag) this.shakeMag = state.shake;
      this.shakeMag = Math.max(0, this.shakeMag - dt * 2.4);
      const sx = (Math.random() - 0.5) * this.shakeMag * 0.9;
      const sy = (Math.random() - 0.5) * this.shakeMag * 0.6 + bumpY * 0.6;

      this.camera.position.set(worldPlayerX * 0.7 + sx, 3.6 + sy, -8.5 - (state.isNitro ? 0.65 : 0));
      this.camera.lookAt(worldPlayerX * 0.45, 1.2, 24);
    }

    render(dt) {
      this.time += dt;
      if (this.mode === "menu" || this.mode === "garage") {
        if (!this.isDragging) {
          this.yawAngle += (this.mode === "garage" ? 0.42 : 0.26) * dt + this.dragYawVel * dt;
          this.dragYawVel *= 0.92;
        }
        this.showroomCarPivot.rotation.y = this.yawAngle;

        const isWide = window.innerWidth >= window.innerHeight;
        this.camera.fov = isWide ? 38 : 46;
        // Center car cleanly in unobstructed pure white studio
        this.camera.position.set(0, isWide ? 1.85 : 2.25, isWide ? 7.4 : 8.8);
        this.camera.lookAt(0, 0.65, 0);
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
})();
