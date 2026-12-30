/* Apex Drive Car v2.2.0 — High-Detail Clearcoat Curved 3D Cars + Optional GLTFLoader (./car.glb) */
(function () {
  "use strict";

  let glbChecked = false;
  let glbAvailable = false;
  let cachedGlbTemplate = null;

  function makePaintMaterial(carDef) {
    const THREE = window.THREE;
    const params = {
      color: new THREE.Color(carDef.color || "#f5f7fa"),
      metalness: carDef.metalness != null ? carDef.metalness : 0.48,
      roughness: carDef.roughness != null ? carDef.roughness : 0.12
    };
    if (typeof THREE.MeshPhysicalMaterial === "function") {
      return new THREE.MeshPhysicalMaterial(Object.assign(params, {
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 0.95
      }));
    }
    return new THREE.MeshStandardMaterial(params);
  }

  function makeExtrudedSideProfile(points, width, bevelSize) {
    const THREE = window.THREE;
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      shape.lineTo(points[i][0], points[i][1]);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: true,
      bevelThickness: bevelSize,
      bevelSize: bevelSize,
      bevelSegments: 4,
      curveSegments: 12
    });
    // Center along X (extrusion depth) and rotate so shape X maps to +Z (forward)
    geo.translate(0, 0, -width / 2);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  function tryLoadOptionalGlb(onLoaded) {
    if (cachedGlbTemplate) {
      onLoaded(cachedGlbTemplate.clone(true));
      return;
    }
    if (glbChecked && !glbAvailable) return;
    if (!window.THREE || !window.THREE.GLTFLoader) return;

    glbChecked = true;
    fetch("./car.glb", { method: "HEAD" })
      .then((res) => {
        if (!res.ok) return;
        glbAvailable = true;
        const loader = new window.THREE.GLTFLoader();
        loader.load(
          "./car.glb",
          (gltf) => {
            const root = gltf.scene;
            const box = new window.THREE.Box3().setFromObject(root);
            const size = box.getSize(new window.THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 4.6 / maxDim;
            root.scale.setScalar(scale);
            const box2 = new window.THREE.Box3().setFromObject(root);
            const center = box2.getCenter(new window.THREE.Vector3());
            root.position.set(-center.x, -box2.min.y, -center.z);
            cachedGlbTemplate = root;
            onLoaded(root.clone(true));
          },
          undefined,
          () => { /* silent fallback */ }
        );
      })
      .catch(() => { /* silent fallback when ./car.glb is absent */ });
  }

  function buildSportsCar(carDef, options) {
    const THREE = window.THREE;
    const opts = options || {};
    const group = new THREE.Group();
    const isSuv = carDef.bodyStyle === "suv";

    const bodyMat = makePaintMaterial(carDef);
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x161b24,
      metalness: 0.45,
      roughness: 0.36
    });
    const glassMat = typeof THREE.MeshPhysicalMaterial === "function"
      ? new THREE.MeshPhysicalMaterial({
          color: 0x0b1a2e,
          metalness: 0.15,
          roughness: 0.05,
          transmission: 0.25,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.88
        })
      : new THREE.MeshStandardMaterial({
          color: 0x0c1e36,
          metalness: 0.9,
          roughness: 0.06,
          transparent: true,
          opacity: 0.86
        });

    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x14171c, metalness: 0.06, roughness: 0.88 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd8e1ed, metalness: 0.95, roughness: 0.16 });
    const discMat = new THREE.MeshStandardMaterial({ color: 0x8d99a8, metalness: 0.9, roughness: 0.28 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(carDef.caliperColor || "#ff2a2a"), metalness: 0.5, roughness: 0.28 });
    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xe6fbff });
    const taillights = [];
    const nitroFlames = [];
    const wheels = [];

    const proceduralWrap = new THREE.Group();

    if (isSuv) {
      // Sleek beveled Off-Road 4x4 SUV silhouette
      const suvProfile = [
        [-2.22, 0.52], [-2.18, 1.24], [-1.92, 1.88], [-1.52, 2.02],
        [0.48, 2.02], [1.04, 1.38], [2.08, 1.22], [2.25, 0.92],
        [2.24, 0.52]
      ];
      const suvMesh = new THREE.Mesh(makeExtrudedSideProfile(suvProfile, 1.84, 0.14), bodyMat);
      suvMesh.castShadow = true;
      suvMesh.receiveShadow = true;
      proceduralWrap.add(suvMesh);

      const glassBand = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.48, 2.52), glassMat);
      glassBand.position.set(0, 1.66, -0.45);
      proceduralWrap.add(glassBand);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.62, 0.08), glassMat);
      windshield.position.set(0, 1.66, 0.86);
      windshield.rotation.x = -0.58;
      proceduralWrap.add(windshield);

      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.34, 0.12), carbonMat);
      grille.position.set(0, 0.96, 2.34);
      proceduralWrap.add(grille);

      // Roof rack + LED bar
      [-0.72, 0.72].forEach((x) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 2.1), carbonMat);
        rail.position.set(x, 2.18, -0.5);
        proceduralWrap.add(rail);
      });
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.09, 0.12), headlightMat);
      ledBar.position.set(0, 2.2, 0.45);
      proceduralWrap.add(ledBar);

      // Rear-mounted spare tire
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.26, 20), rubberMat);
      spare.rotation.x = Math.PI / 2;
      spare.position.set(0, 1.24, -2.42);
      proceduralWrap.add(spare);
      const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.28, 12), rimMat);
      spareRim.rotation.x = Math.PI / 2;
      spareRim.position.set(0, 1.24, -2.42);
      proceduralWrap.add(spareRim);

      [-0.72, 0.72].forEach((x) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.1), headlightMat);
        hl.position.set(x, 1.04, 2.34);
        proceduralWrap.add(hl);

        const tm = new THREE.MeshBasicMaterial({ color: 0xdd1122 });
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.1), tm);
        tl.position.set(x, 1.18, -2.33);
        proceduralWrap.add(tl);
        taillights.push(tm);
      });
    } else {
      /* ===== SLEEK CURVED AERODYNAMIC SUPERCAR PROFILE ===== */
      const lowerProfile = carDef.bodyStyle === "hyper"
        ? [[-2.28, 0.34], [-2.22, 0.8], [-1.72, 0.92], [-0.9, 0.88], [0.75, 0.82], [1.65, 0.7], [2.28, 0.44], [2.32, 0.26], [-2.24, 0.26]]
        : [[-2.22, 0.34], [-2.18, 0.78], [-1.55, 0.88], [0.72, 0.82], [1.72, 0.68], [2.26, 0.46], [2.28, 0.26], [-2.18, 0.26]];

      const bodyShell = new THREE.Mesh(makeExtrudedSideProfile(lowerProfile, 1.84, 0.16), bodyMat);
      bodyShell.castShadow = true;
      bodyShell.receiveShadow = true;
      proceduralWrap.add(bodyShell);

      // Sculpted aerodynamic teardrop glass canopy
      const canopyProfile = [
        [-1.42, 0.82], [-0.72, 1.24], [0.22, 1.24], [1.06, 0.82]
      ];
      const canopyMesh = new THREE.Mesh(makeExtrudedSideProfile(canopyProfile, 1.38, 0.12), glassMat);
      canopyMesh.castShadow = true;
      proceduralWrap.add(canopyMesh);

      // Roof cap strip painted in body color for authentic supercar silhouette
      const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.96), bodyMat);
      roofCap.position.set(0, 1.35, -0.26);
      proceduralWrap.add(roofCap);

      // Carbon front splitter & side skirts
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.055, 0.42), carbonMat);
      splitter.position.set(0, 0.2, 2.2);
      proceduralWrap.add(splitter);

      const frontIntake = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.2, 0.14), carbonMat);
      frontIntake.position.set(0, 0.36, 2.34);
      proceduralWrap.add(frontIntake);

      [-1, 1].forEach((side) => {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 2.45), carbonMat);
        skirt.position.set(side * 1.04, 0.24, 0);
        proceduralWrap.add(skirt);

        // Aero intake side blade
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.72), carbonMat);
        blade.position.set(side * 1.05, 0.58, -0.35);
        proceduralWrap.add(blade);

        // Curved sleek mirror
        const mStem = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.09), carbonMat);
        mStem.position.set(side * 0.94, 0.94, 0.58);
        proceduralWrap.add(mStem);
        const mCap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), bodyMat);
        mCap.scale.set(1.2, 0.65, 1.35);
        mCap.position.set(side * 1.1, 0.98, 0.56);
        proceduralWrap.add(mCap);
      });

      // Rear carbon diffuser with fins
      const diff = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 0.24), carbonMat);
      diff.position.set(0, 0.34, -2.3);
      proceduralWrap.add(diff);
      [-0.6, -0.2, 0.2, 0.6].forEach((fx) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.2, 0.2), carbonMat);
        fin.position.set(fx, 0.3, -2.38);
        proceduralWrap.add(fin);
      });

      // Rear GT Wing / Ducktail / Twin Aero
      if (carDef.spoilerStyle === "ducktail") {
        const duck = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.16, 0.34), bodyMat);
        duck.position.set(0, 0.96, -2.14);
        duck.rotation.x = -0.36;
        proceduralWrap.add(duck);
      } else {
        const wingW = carDef.spoilerStyle === "wide" ? 2.24 : 2.08;
        [-0.66, 0.66].forEach((sx) => {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.36, 0.26), carbonMat);
          strut.position.set(sx, 1.0, -2.06);
          proceduralWrap.add(strut);
        });
        const wing = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.06, 0.36), carbonMat);
        wing.position.set(0, 1.19, -2.14);
        wing.castShadow = true;
        proceduralWrap.add(wing);
        [-wingW / 2, wingW / 2].forEach((px) => {
          const pl = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.26, 0.46), carbonMat);
          pl.position.set(px, 1.19, -2.14);
          proceduralWrap.add(pl);
        });
      }

      // Razor LED Headlights
      [-0.68, 0.68].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.075, 0.12), headlightMat);
        hl.position.set(hx, 0.6, 2.25);
        proceduralWrap.add(hl);
      });

      // Continuous Glowing Brake Light Strip
      const barMat = new THREE.MeshBasicMaterial({ color: 0xcc1128 });
      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.075, 0.1), barMat);
      tailBar.position.set(0, 0.72, -2.35);
      proceduralWrap.add(tailBar);
      taillights.push(barMat);

      [-0.76, 0.76].forEach((tx) => {
        const tm = new THREE.MeshBasicMaterial({ color: 0xdd1128 });
        const pod = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.1), tm);
        pod.position.set(tx, 0.72, -2.35);
        proceduralWrap.add(pod);
        taillights.push(tm);
      });
    }

    // Twin Exhaust Pipes + Bright Blue Nitro Exhaust Flames
    const exhaustMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.96, roughness: 0.14 });
    [-0.44, 0.44].forEach((ex) => {
      const pipeY = isSuv ? 0.56 : 0.34;
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.26, 14), exhaustMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, pipeY, -2.42);
      group.add(pipe);

      const flameGroup = new THREE.Group();
      flameGroup.position.set(ex, pipeY, -2.54);
      const outer = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 1.95, 10),
        new THREE.MeshBasicMaterial({ color: 0x0088ff, transparent: true, opacity: 0.85, depthWrite: false })
      );
      outer.rotation.x = -Math.PI / 2;
      outer.position.z = -0.96;
      flameGroup.add(outer);

      const inner = new THREE.Mesh(
        new THREE.ConeGeometry(0.095, 1.32, 8),
        new THREE.MeshBasicMaterial({ color: 0xd0faff, transparent: true, opacity: 0.96, depthWrite: false })
      );
      inner.rotation.x = -Math.PI / 2;
      inner.position.z = -0.66;
      flameGroup.add(inner);
      flameGroup.visible = false;
      group.add(flameGroup);
      nitroFlames.push(flameGroup);
    });

    // 4 Realistic Alloy Wheels + Brake Discs + Calipers
    const wy = isSuv ? 0.5 : 0.38;
    const wr = isSuv ? 0.5 : 0.38;
    const rr = isSuv ? 0.5 : 0.4;
    const wheelCoords = [
      [-1.08, wy, 1.38, wr, isSuv ? 0.36 : 0.28],
      [1.08, wy, 1.38, wr, isSuv ? 0.36 : 0.28],
      [-1.1, isSuv ? wy : 0.4, -1.34, rr, isSuv ? 0.38 : 0.34],
      [1.1, isSuv ? wy : 0.4, -1.34, rr, isSuv ? 0.38 : 0.34]
    ];

    wheelCoords.forEach(([wx, y, wz, radius, width]) => {
      const wPivot = new THREE.Group();
      wPivot.position.set(wx, y, wz);

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), rubberMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wPivot.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width + 0.02, 18), rimMat);
      rim.rotation.z = Math.PI / 2;
      wPivot.add(rim);

      const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width + 0.03, 16), discMat);
      disc.rotation.z = Math.PI / 2;
      wPivot.add(disc);

      for (let s = 0; s < 5; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.045, radius * 1.18, 0.05), rimMat);
        spoke.rotation.x = (s * Math.PI) / 5;
        wPivot.add(spoke);
      }

      const cal = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, radius * 0.28, radius * 0.2), caliperMat);
      cal.position.set(0, radius * 0.36, 0.06);
      wPivot.add(cal);

      proceduralWrap.add(wPivot);
      wheels.push(wPivot);
    });

    group.add(proceduralWrap);

    // Optional ./car.glb auto-upgrade (silent fallback to procedural supercar if absent)
    if (opts.allowGlb && carDef.id === "apex_gt") {
      tryLoadOptionalGlb((glbMesh) => {
        proceduralWrap.visible = false;
        group.add(glbMesh);
      });
    }

    // Soft grounded radial studio shadow (no hard rectangular edges on white floor)
    if (!buildSportsCar._shadowTex) {
      const sc = document.createElement("canvas");
      sc.width = 128;
      sc.height = 128;
      const sctx = sc.getContext("2d");
      const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      grad.addColorStop(0.0, "rgba(15, 23, 42, 0.72)");
      grad.addColorStop(0.45, "rgba(15, 23, 42, 0.32)");
      grad.addColorStop(0.8, "rgba(15, 23, 42, 0.08)");
      grad.addColorStop(1.0, "rgba(15, 23, 42, 0.0)");
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 128, 128);
      buildSportsCar._shadowTex = new THREE.CanvasTexture(sc);
    }
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.35, 6.1),
      new THREE.MeshBasicMaterial({
        map: buildSportsCar._shadowTex,
        transparent: true,
        opacity: opts.isStudio ? 0.55 : 0.65,
        depthWrite: false
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    group.add(shadow);

    group.userData = { wheels, nitroFlames, taillights, bodyMat, carDef };
    return group;
  }

  function buildTrafficCar(colorHex, isVan) {
    const THREE = window.THREE;
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(colorHex), metalness: 0.45, roughness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x102238, metalness: 0.85, roughness: 0.1 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.9 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });

    const h = isVan ? 1.45 : 0.62;
    const l = isVan ? 4.9 : 4.2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.94, h, l), bodyMat);
    body.position.y = isVan ? 1.0 : 0.62;
    body.castShadow = true;
    g.add(body);
    if (!isVan) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 2.2), bodyMat);
      top.position.set(0, 1.18, -0.15);
      g.add(top);
    }
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.68, isVan ? 0.56 : 0.42, isVan ? 0.12 : 2.26), glassMat);
    win.position.set(0, isVan ? 1.3 : 1.16, isVan ? l / 2 - 0.04 : -0.15);
    g.add(win);
    [-0.65, 0.65].forEach((x) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.06), tailMat);
      tl.position.set(x, 0.72, -l / 2 - 0.01);
      g.add(tl);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.06), headMat);
      hl.position.set(x, 0.72, l / 2 + 0.01);
      g.add(hl);
    });
    [[-0.92, 0.34, 1.35], [0.92, 0.34, 1.35], [-0.92, 0.34, -1.35], [0.92, 0.34, -1.35]].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12), tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      g.add(w);
    });
    return g;
  }

  window.CarBuilder3D = { buildSportsCar, buildTrafficCar };
})();
