/* Apex Drive Car — Upgraded Realistic 3D Sports Car & Off-Road SUV Builder */
(function () {
  "use strict";

  function buildSportsCar(carDef, options) {
    const THREE = window.THREE;
    const opts = options || {};
    const group = new THREE.Group();
    const isSuv = carDef.bodyStyle === "suv";

    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(carDef.color),
      metalness: carDef.metalness != null ? carDef.metalness : 0.85,
      roughness: carDef.roughness != null ? carDef.roughness : 0.16
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(carDef.secondaryColor || "#141820"),
      metalness: 0.6,
      roughness: 0.34
    });

    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x16191f,
      metalness: 0.45,
      roughness: 0.48
    });

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x11253f,
      metalness: 0.92,
      roughness: 0.08,
      transparent: true,
      opacity: 0.88
    });

    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x15171c,
      metalness: 0.08,
      roughness: 0.88
    });

    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f2,
      metalness: 0.95,
      roughness: 0.16
    });

    const caliperMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(carDef.caliperColor || "#ff2a2a"),
      metalness: 0.55,
      roughness: 0.3
    });

    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xe8fbff });
    const taillights = [];
    const nitroFlames = [];
    const wheels = [];

    if (isSuv) {
      /* ===== RUGGED OFF-ROAD 4X4 SUV MESH ===== */
      const under = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 4.55), carbonMat);
      under.position.set(0, 0.52, 0);
      under.castShadow = true;
      group.add(under);

      // Lower body box
      const lower = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.72, 4.45), bodyMat);
      lower.position.set(0, 0.98, 0);
      lower.castShadow = true;
      lower.receiveShadow = true;
      group.add(lower);

      // Hood power bulge
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 1.38), bodyMat);
      hood.position.set(0, 1.38, 1.38);
      group.add(hood);

      // Upper cabin greenhouse
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.76, 2.75), bodyMat);
      cabin.position.set(0, 1.72, -0.45);
      cabin.castShadow = true;
      group.add(cabin);

      // Tinted windows
      const frontWin = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.58, 0.08), glassMat);
      frontWin.position.set(0, 1.72, 0.94);
      frontWin.rotation.x = -0.18;
      group.add(frontWin);

      const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.54, 0.08), glassMat);
      rearWin.position.set(0, 1.72, -1.84);
      group.add(rearWin);

      [-1, 1].forEach((side) => {
        const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 2.25), glassMat);
        sWin.position.set(side * 0.98, 1.72, -0.45);
        group.add(sWin);

        // Rugged wheel arch flares
        const fArch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 1.15), carbonMat);
        fArch.position.set(side * 1.1, 0.74, 1.38);
        group.add(fArch);
        const rArch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 1.15), carbonMat);
        rArch.position.set(side * 1.1, 0.74, -1.36);
        group.add(rArch);

        // Side steps
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 1.78), carbonMat);
        step.position.set(side * 1.1, 0.45, 0);
        group.add(step);

        // Roof rack rail
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 2.25), carbonMat);
        rail.position.set(side * 0.76, 2.16, -0.48);
        group.add(rail);
      });

      // Roof rack crossbars + light bar
      [-1.1, -0.4, 0.3].forEach((rz) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 0.09), carbonMat);
        bar.position.set(0, 2.2, rz);
        group.add(bar);
      });
      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.1, 0.12), headlightMat);
      lightBar.position.set(0, 2.18, 0.85);
      group.add(lightBar);

      // Front bull bar
      const bull = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.36, 0.16), carbonMat);
      bull.position.set(0, 0.88, 2.3);
      group.add(bull);

      // Rear-mounted spare tire
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.28, 16), rubberMat);
      spare.rotation.x = Math.PI / 2;
      spare.position.set(0, 1.24, -2.35);
      group.add(spare);
      const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.3, 12), rimMat);
      spareRim.rotation.x = Math.PI / 2;
      spareRim.position.set(0, 1.24, -2.35);
      group.add(spareRim);

      // Headlights & Taillights
      [-0.74, 0.74].forEach((x) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), headlightMat);
        hl.position.set(x, 1.12, 2.24);
        group.add(hl);

        const tm = new THREE.MeshBasicMaterial({ color: 0xdd1122 });
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.08), tm);
        tl.position.set(x, 1.18, -2.24);
        group.add(tl);
        taillights.push(tm);
      });
    } else {
      /* ===== SLEEK SPORTS / HYPERCAR MESH ===== */
      const under = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.18, 4.52), carbonMat);
      under.position.set(0, 0.3, 0);
      under.castShadow = true;
      group.add(under);

      const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 0.44), carbonMat);
      splitter.position.set(0, 0.24, 2.18);
      group.add(splitter);

      const bodyW = carDef.bodyStyle === "hyper" ? 2.12 : 2.02;
      const bodyH = carDef.bodyStyle === "wedge" ? 0.44 : 0.48;
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, 4.36), bodyMat);
      lowerBody.position.set(0, 0.56, -0.02);
      lowerBody.castShadow = true;
      lowerBody.receiveShadow = true;
      group.add(lowerBody);

      // Sculpted sloping hood
      const hood = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.14, 0.2, 1.62), bodyMat);
      hood.position.set(0, 0.78, 1.32);
      hood.rotation.x = 0.16;
      hood.castShadow = true;
      group.add(hood);

      // Center racing stripe (carbon / secondary)
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.022, 4.24), accentMat);
      stripe.position.set(0, 0.82, 0.02);
      group.add(stripe);

      [-1, 1].forEach((side) => {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 2.48), carbonMat);
        skirt.position.set(side * (bodyW / 2 + 0.01), 0.32, 0);
        group.add(skirt);

        const fFender = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 1.15), bodyMat);
        fFender.position.set(side * (bodyW / 2 - 0.04), 0.7, 1.34);
        group.add(fFender);

        const rFender = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 1.24), bodyMat);
        rFender.position.set(side * (bodyW / 2 - 0.02), 0.75, -1.28);
        group.add(rFender);

        // Aero intake scoop
        const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.74), carbonMat);
        scoop.position.set(side * (bodyW / 2 + 0.01), 0.56, -0.45);
        group.add(scoop);

        // Sleek wing mirror
        const mStem = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.1), carbonMat);
        mStem.position.set(side * 0.96, 0.94, 0.58);
        group.add(mStem);
        const mCap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.18), bodyMat);
        mCap.position.set(side * 1.1, 0.98, 0.56);
        group.add(mCap);
      });

      // Aerodynamic cockpit canopy
      const cabinW = carDef.bodyStyle === "hyper" ? 1.54 : 1.46;
      const cabinH = carDef.bodyStyle === "wedge" ? 0.42 : 0.46;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabinW, cabinH, 1.88), bodyMat);
      cabin.position.set(0, 0.98, -0.18);
      cabin.castShadow = true;
      group.add(cabin);

      const roofAccent = new THREE.Mesh(new THREE.BoxGeometry(cabinW - 0.32, 0.04, 1.45), accentMat);
      roofAccent.position.set(0, 1.22, -0.2);
      group.add(roofAccent);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(cabinW - 0.08, 0.48, 0.08), glassMat);
      windshield.position.set(0, 0.98, 0.88);
      windshield.rotation.x = -0.84;
      group.add(windshield);

      const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(cabinW - 0.12, 0.44, 0.08), glassMat);
      rearGlass.position.set(0, 0.96, -1.24);
      rearGlass.rotation.x = 0.96;
      group.add(rearGlass);

      [-1, 1].forEach((side) => {
        const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.27, 1.46), glassMat);
        sWin.position.set(side * (cabinW / 2 + 0.005), 1.0, -0.16);
        group.add(sWin);
      });

      // Rear diffuser + vertical fins
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 0.28), carbonMat);
      diffuser.position.set(0, 0.34, -2.2);
      group.add(diffuser);
      [-0.6, -0.2, 0.2, 0.6].forEach((fx) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.22), accentMat);
        fin.position.set(fx, 0.3, -2.28);
        group.add(fin);
      });

      // Detailed Rear Spoilers
      if (carDef.spoilerStyle === "ducktail") {
        const duck = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.18, 0.34), bodyMat);
        duck.position.set(0, 0.93, -2.06);
        duck.rotation.x = -0.36;
        group.add(duck);
      } else if (carDef.spoilerStyle === "twin") {
        [-0.68, 0.68].forEach((sx) => {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.26), carbonMat);
          p.position.set(sx, 1.0, -1.98);
          group.add(p);
        });
        const top = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.06, 0.34), carbonMat);
        top.position.set(0, 1.24, -2.04);
        group.add(top);
        const low = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 0.28), bodyMat);
        low.position.set(0, 1.08, -2.02);
        group.add(low);
        [-1.09, 1.09].forEach((px) => {
          const pl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.44), carbonMat);
          pl.position.set(px, 1.18, -2.04);
          group.add(pl);
        });
      } else {
        const wingW = carDef.spoilerStyle === "wide" ? 2.22 : 2.02;
        [-0.64, 0.64].forEach((sx) => {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.26), carbonMat);
          strut.position.set(sx, 0.96, -1.96);
          group.add(strut);
        });
        const wing = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.07, 0.36), carbonMat);
        wing.position.set(0, 1.16, -2.04);
        wing.castShadow = true;
        group.add(wing);
        [-wingW / 2, wingW / 2].forEach((px) => {
          const pl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.46), bodyMat);
          pl.position.set(px, 1.16, -2.04);
          group.add(pl);
        });
      }

      // LED Headlights
      [-0.68, 0.68].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.08), headlightMat);
        hl.position.set(hx, 0.64, 2.19);
        group.add(hl);
      });

      // Full-width glowing Brake Light Bar
      const barMat = new THREE.MeshBasicMaterial({ color: 0xcc1128 });
      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.075, 0.07), barMat);
      tailBar.position.set(0, 0.69, -2.19);
      group.add(tailBar);
      taillights.push(barMat);

      [-0.74, 0.74].forEach((tx) => {
        const tm = new THREE.MeshBasicMaterial({ color: 0xdd1128 });
        const pod = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), tm);
        pod.position.set(tx, 0.69, -2.19);
        group.add(pod);
        taillights.push(tm);
      });
    }

    // Twin Exhaust Pipes + Bright Blue Nitro Exhaust Flames
    const exhaustMat = new THREE.MeshStandardMaterial({ color: 0xc2cbd6, metalness: 0.95, roughness: 0.18 });
    [-0.44, 0.44].forEach((ex) => {
      const pipeY = isSuv ? 0.56 : 0.36;
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.24, 12), exhaustMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, pipeY, -2.28);
      group.add(pipe);

      const flameGroup = new THREE.Group();
      flameGroup.position.set(ex, pipeY, -2.4);

      const outerCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 1.95, 10),
        new THREE.MeshBasicMaterial({ color: 0x0088ff, transparent: true, opacity: 0.85, depthWrite: false })
      );
      outerCone.rotation.x = -Math.PI / 2;
      outerCone.position.z = -0.96;
      flameGroup.add(outerCone);

      const innerCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.095, 1.32, 8),
        new THREE.MeshBasicMaterial({ color: 0xcbfaff, transparent: true, opacity: 0.96, depthWrite: false })
      );
      innerCone.rotation.x = -Math.PI / 2;
      innerCone.position.z = -0.66;
      flameGroup.add(innerCone);

      flameGroup.visible = false;
      group.add(flameGroup);
      nitroFlames.push(flameGroup);
    });

    // 4 Spinning Alloy Wheels
    const wheelY = isSuv ? 0.5 : 0.37;
    const wheelR = isSuv ? 0.5 : 0.37;
    const rearR = isSuv ? 0.5 : 0.39;
    const wheelPositions = [
      [-1.06, wheelY, 1.36, wheelR, isSuv ? 0.36 : 0.28],
      [1.06, wheelY, 1.36, wheelR, isSuv ? 0.36 : 0.28],
      [-1.08, isSuv ? wheelY : 0.39, -1.32, rearR, isSuv ? 0.38 : 0.34],
      [1.08, isSuv ? wheelY : 0.39, -1.32, rearR, isSuv ? 0.38 : 0.34]
    ];

    wheelPositions.forEach(([wx, wy, wz, radius, width]) => {
      const wPivot = new THREE.Group();
      wPivot.position.set(wx, wy, wz);

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), rubberMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wPivot.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, width + 0.02, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      wPivot.add(rim);

      for (let s = 0; s < 5; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, radius * 1.14, 0.055), rimMat);
        spoke.rotation.x = (s * Math.PI) / 5;
        wPivot.add(spoke);
      }

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, width + 0.06, 10), caliperMat);
      hub.rotation.z = Math.PI / 2;
      wPivot.add(hub);

      group.add(wPivot);
      wheels.push(wPivot);
    });

    // Grounded Contact Shadow
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 5.2),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: opts.isDay ? 0.36 : 0.42, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    group.add(shadow);

    group.userData = {
      wheels,
      nitroFlames,
      taillights,
      bodyMat,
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
      roughness: 0.32
    });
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
