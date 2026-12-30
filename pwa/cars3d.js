/* Epic Drive Car — High-Craft Three.js Sports Car & Traffic Builder */
(function () {
  "use strict";

  function buildSportsCar(carDef, options) {
    const THREE = window.THREE;
    const opts = options || {};
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(carDef.color),
      metalness: carDef.metalness != null ? carDef.metalness : 0.88,
      roughness: carDef.roughness != null ? carDef.roughness : 0.16
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(carDef.secondaryColor || "#ff6a00"),
      metalness: 0.65,
      roughness: 0.28,
      emissive: new THREE.Color(carDef.secondaryColor || "#ff6a00"),
      emissiveIntensity: 0.12
    });

    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x111318,
      metalness: 0.45,
      roughness: 0.45
    });

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0b1628,
      metalness: 0.95,
      roughness: 0.06,
      transparent: true,
      opacity: 0.88
    });

    const wheelRubberMat = new THREE.MeshStandardMaterial({
      color: 0x121316,
      metalness: 0.1,
      roughness: 0.85
    });

    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xd9e1ec,
      metalness: 0.95,
      roughness: 0.18
    });

    const caliperMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(carDef.caliperColor || "#ff6a00"),
      metalness: 0.5,
      roughness: 0.35
    });

    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xdcf8ff });
    const taillightMat = new THREE.MeshBasicMaterial({ color: 0xff1f3d });

    // Grounded underbody chassis + splitter
    const underGeo = new THREE.BoxGeometry(2.04, 0.2, 4.45);
    const underMesh = new THREE.Mesh(underGeo, carbonMat);
    underMesh.position.set(0, 0.32, 0);
    underMesh.castShadow = true;
    underMesh.receiveShadow = true;
    group.add(underMesh);

    // Front splitter accent lip
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.06, 0.42), accentMat);
    splitter.position.set(0, 0.25, 2.15);
    group.add(splitter);

    // Main sculpted lower body
    const bodyWidth = carDef.bodyStyle === "hyper" ? 2.08 : 1.98;
    const bodyHeight = carDef.bodyStyle === "wedge" ? 0.46 : 0.52;
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth, bodyHeight, 4.3), bodyMat);
    lowerBody.position.set(0, 0.58, -0.02);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    group.add(lowerBody);

    // Sloping aerodynamic hood
    const hoodGeo = new THREE.BoxGeometry(bodyWidth - 0.12, 0.22, 1.55);
    const hood = new THREE.Mesh(hoodGeo, bodyMat);
    hood.position.set(0, 0.8, 1.32);
    hood.rotation.x = 0.15;
    hood.castShadow = true;
    group.add(hood);

    // Center racing stripe accent
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 4.18), accentMat);
    stripe.position.set(0, 0.86, 0.02);
    group.add(stripe);

    // Flared side skirts with accent trim
    [-1, 1].forEach((side) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.4), accentMat);
      skirt.position.set(side * (bodyWidth / 2 + 0.01), 0.34, 0.0);
      group.add(skirt);

      // Front & rear fenders
      const fFender = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 1.1), bodyMat);
      fFender.position.set(side * (bodyWidth / 2 - 0.04), 0.72, 1.32);
      group.add(fFender);

      const rFender = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 1.2), bodyMat);
      rFender.position.set(side * (bodyWidth / 2 - 0.02), 0.76, -1.28);
      group.add(rFender);

      // Side air intake scoop
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.68), carbonMat);
      scoop.position.set(side * (bodyWidth / 2 + 0.01), 0.58, -0.45);
      group.add(scoop);

      // Side mirror
      const mirrorStem = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.1), carbonMat);
      mirrorStem.position.set(side * 0.98, 0.96, 0.58);
      group.add(mirrorStem);
      const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.18), accentMat);
      mirrorCap.position.set(side * 1.1, 1.0, 0.56);
      group.add(mirrorCap);
    });

    // Sculpted Cabin Canopy
    const cabinW = carDef.bodyStyle === "hyper" ? 1.52 : 1.44;
    const cabinH = carDef.bodyStyle === "wedge" ? 0.44 : 0.48;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabinW, cabinH, 1.85), bodyMat);
    cabin.position.set(0, 1.02, -0.2);
    cabin.castShadow = true;
    group.add(cabin);

    // Tinted windshield (sloped forward)
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(cabinW - 0.1, 0.46, 0.08), glassMat);
    windshield.position.set(0, 1.02, 0.85);
    windshield.rotation.x = -0.82;
    group.add(windshield);

    // Rear glass louvers
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(cabinW - 0.12, 0.42, 0.08), glassMat);
    rearGlass.position.set(0, 1.0, -1.25);
    rearGlass.rotation.x = 0.95;
    group.add(rearGlass);

    // Side windows
    [-1, 1].forEach((side) => {
      const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 1.45), glassMat);
      sideWin.position.set(side * (cabinW / 2 + 0.005), 1.03, -0.18);
      group.add(sideWin);
    });

    // Rear diffuser
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.22, 0.26), carbonMat);
    diffuser.position.set(0, 0.36, -2.18);
    group.add(diffuser);

    // Distinct Spoiler Styles per Car
    if (carDef.spoilerStyle === "ducktail") {
      const duck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.32), accentMat);
      duck.position.set(0, 0.96, -2.02);
      duck.rotation.x = -0.35;
      group.add(duck);
    } else if (carDef.spoilerStyle === "twin") {
      [-0.65, 0.65].forEach((sx) => {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.24), carbonMat);
        pylon.position.set(sx, 1.02, -1.96);
        group.add(pylon);
      });
      const upper = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 0.34), carbonMat);
      upper.position.set(0, 1.24, -2.02);
      upper.rotation.x = -0.08;
      group.add(upper);
      const lower = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.05, 0.28), accentMat);
      lower.position.set(0, 1.08, -2.0);
      group.add(lower);
      [-1.07, 1.07].forEach((px) => {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.42), accentMat);
        plate.position.set(px, 1.18, -2.02);
        group.add(plate);
      });
    } else {
      const wingW = carDef.spoilerStyle === "wide" ? 2.18 : 1.98;
      [-0.62, 0.62].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.26), carbonMat);
        strut.position.set(sx, 0.98, -1.94);
        group.add(strut);
      });
      const wing = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.07, 0.36), accentMat);
      wing.position.set(0, 1.17, -2.0);
      wing.rotation.x = -0.06;
      wing.castShadow = true;
      group.add(wing);
      [-wingW / 2, wingW / 2].forEach((px) => {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.44), carbonMat);
        plate.position.set(px, 1.17, -2.0);
        group.add(plate);
      });
    }

    // Glowing Headlights (front = +Z)
    [-0.68, 0.68].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.08), headlightMat);
      hl.position.set(hx, 0.66, 2.15);
      group.add(hl);
    });

    // Subtle headlight glow bar on road if racing
    if (opts.headlightBeams) {
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xdff8ff,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8.5), beamMat);
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(0, 0.06, 6.4);
      group.add(beam);
    }

    // Glowing Taillights (rear = -Z) — exposed so brake intensifies brightness
    const taillights = [];
    const barMat = taillightMat.clone();
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.07, 0.06), barMat);
    tailBar.position.set(0, 0.72, -2.16);
    group.add(tailBar);
    taillights.push(barMat);

    [-0.72, 0.72].forEach((tx) => {
      const tm = taillightMat.clone();
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), tm);
      pod.position.set(tx, 0.72, -2.16);
      group.add(pod);
      taillights.push(tm);
    });

    // Twin Exhaust Pipes + Bright Blue Nitro Exhaust Flames
    const exhaustMat = new THREE.MeshStandardMaterial({ color: 0xb0bac9, metalness: 0.95, roughness: 0.2 });
    const nitroFlames = [];
    [-0.44, 0.44].forEach((ex) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.24, 12), exhaustMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, 0.38, -2.26);
      group.add(pipe);

      // Outer blue glow cone
      const flameGroup = new THREE.Group();
      flameGroup.position.set(ex, 0.38, -2.38);

      const outerMat = new THREE.MeshBasicMaterial({
        color: 0x0088ff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false
      });
      const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.85, 10), outerMat);
      outerCone.rotation.x = -Math.PI / 2;
      outerCone.position.z = -0.92;
      flameGroup.add(outerCone);

      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xbef6ff,
        transparent: true,
        opacity: 0.95,
        depthWrite: false
      });
      const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 1.25, 8), innerMat);
      innerCone.rotation.x = -Math.PI / 2;
      innerCone.position.z = -0.62;
      flameGroup.add(innerCone);

      flameGroup.visible = false;
      group.add(flameGroup);
      nitroFlames.push(flameGroup);
    });

    // 4 Spinning Alloy Wheels with Brake Calipers
    const wheels = [];
    const wheelPositions = [
      [-1.02, 0.37, 1.32],
      [1.02, 0.37, 1.32],
      [-1.04, 0.39, -1.28],
      [1.04, 0.39, -1.28]
    ];

    wheelPositions.forEach(([wx, wy, wz], idx) => {
      const wPivot = new THREE.Group();
      wPivot.position.set(wx, wy, wz);
      const radius = idx >= 2 ? 0.39 : 0.37;
      const width = idx >= 2 ? 0.34 : 0.28;

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), wheelRubberMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wPivot.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width + 0.02, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      wPivot.add(rim);

      // Spokes for visible spin
      for (let s = 0; s < 5; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, radius * 1.16, 0.055), rimMat);
        spoke.rotation.x = (s * Math.PI) / 5;
        wPivot.add(spoke);
      }

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, width + 0.06, 10), caliperMat);
      hub.rotation.z = Math.PI / 2;
      wPivot.add(hub);

      group.add(wPivot);
      wheels.push(wPivot);
    });

    // Shadow blob underneath for grounded contact
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    const shadowBlob = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 5.1), shadowMat);
    shadowBlob.rotation.x = -Math.PI / 2;
    shadowBlob.position.y = 0.02;
    group.add(shadowBlob);

    group.userData = {
      wheels,
      nitroFlames,
      taillights,
      carDef
    };
    return group;
  }

  function buildTrafficCar(colorHex, isVan) {
    const THREE = window.THREE;
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      metalness: 0.45,
      roughness: 0.35
    });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x101c2d, metalness: 0.85, roughness: 0.1 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x151618, roughness: 0.9 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6d6 });

    const h = isVan ? 1.45 : 0.62;
    const l = isVan ? 4.9 : 4.2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.92, h, l), bodyMat);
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
      tl.position.set(x, 0.7, -l / 2 - 0.01);
      g.add(tl);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.06), headMat);
      hl.position.set(x, 0.7, l / 2 + 0.01);
      g.add(hl);
    });

    [
      [-0.92, 0.34, 1.35],
      [0.92, 0.34, 1.35],
      [-0.92, 0.34, -1.35],
      [0.92, 0.34, -1.35]
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12), tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      g.add(w);
    });

    return g;
  }

  window.CarBuilder3D = { buildSportsCar, buildTrafficCar };
})();
