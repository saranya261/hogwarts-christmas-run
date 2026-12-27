class Wizard {
  constructor(scene) {
    this.group = new THREE.Group();
    this.lane = 1; // 0 = left, 1 = center, 2 = right
    this.targetX = 0;
    this.y = 0;
    this.z = 0;
    this.vy = 0;

    this.isJumping = false;
    this.isSliding = false;
    this.slideTimer = 0;
    this.animTime = 0;
    this.shieldActive = false;

    const robeMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.82 });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.75 });
    const pantMat = new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.85 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 0.55 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6baa0, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x241914, roughness: 0.9 });
    const scarfRed = new THREE.MeshStandardMaterial({ color: 0x7e161d, roughness: 0.88 });
    const scarfGold = new THREE.MeshStandardMaterial({ color: 0xcfa03e, roughness: 0.7 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4d331f, roughness: 0.7 });

    // Torso
    this.torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.26), vestMat);
    this.torso.position.y = 1.24;
    this.torso.castShadow = true;
    this.group.add(this.torso);

    // Open Hogwarts Robe lapels & flowing cape
    [-0.22, 0.22].forEach((lx) => {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.30), robeMat);
      lapel.position.set(lx, 1.18, 0.01);
      lapel.castShadow = true;
      this.group.add(lapel);
    });
    this.cloak = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.05, 0.07), robeMat);
    this.cloak.position.set(0, 1.06, 0.16);
    this.cloak.rotation.x = 0.2;
    this.group.add(this.cloak);

    // Gryffindor Scarf + Tails
    const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.075, 10, 18), scarfRed);
    scarfCollar.rotation.x = Math.PI / 2;
    scarfCollar.position.y = 1.56;
    this.group.add(scarfCollar);

    this.scarfTail = new THREE.Group();
    this.scarfTail.position.set(-0.1, 1.52, 0.18);
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.16, 0.04),
        i % 2 === 0 ? scarfRed : scarfGold
      );
      seg.position.set(0, -i * 0.15, i * 0.06);
      this.scarfTail.add(seg);
    }
    this.group.add(this.scarfTail);

    // Head & Hair
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 18), skinMat);
    head.position.y = 1.78;
    head.castShadow = true;
    this.group.add(head);

    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairTop.position.set(0, 1.81, 0.02);
    this.group.add(hairTop);

    // Articulated Legs
    this.legL = this.createLimb(0.085, 0.72, pantMat, bootMat, true);
    this.legL.position.set(-0.13, 0.90, 0);
    this.group.add(this.legL);

    this.legR = this.createLimb(0.085, 0.72, pantMat, bootMat, true);
    this.legR.position.set(0.13, 0.90, 0);
    this.group.add(this.legR);

    // Articulated Arms + Wand
    this.armL = this.createLimb(0.065, 0.56, robeMat, skinMat, false);
    this.armL.position.set(-0.31, 1.48, 0);
    this.group.add(this.armL);

    this.armR = this.createLimb(0.065, 0.56, robeMat, skinMat, false);
    this.armR.position.set(0.31, 1.48, 0);

    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.52, 7), woodMat);
    wand.rotation.x = -Math.PI / 2.2;
    wand.position.set(0, -0.54, -0.22);
    this.armR.add(wand);

    this.wandLight = new THREE.PointLight(0x7ee8fa, 1.8, 9);
    this.wandLight.position.set(0, -0.54, -0.48);
    this.armR.add(this.wandLight);
    this.group.add(this.armR);

    // Shield Sphere
    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.18, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0x62d9ff, transparent: true, opacity: 0.22, wireframe: true })
    );
    this.shieldMesh.position.y = 1.05;
    this.shieldMesh.visible = false;
    this.group.add(this.shieldMesh);

    scene.add(this.group);
  }

  createLimb(radius, length, mat, tipMat, isLeg) {
    const pivot = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.85, length, 10), mat);
    shaft.position.y = -length / 2;
    shaft.castShadow = true;
    pivot.add(shaft);

    const tip = isLeg
      ? new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.26), tipMat)
      : new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), tipMat);
    tip.position.set(0, -length - (isLeg ? 0.04 : 0), isLeg ? -0.05 : 0);
    pivot.add(tip);
    return pivot;
  }

  setLane(laneIndex, laneWidth) {
    this.lane = Math.max(0, Math.min(2, laneIndex));
    this.targetX = (this.lane - 1) * laneWidth;
  }

  jump() {
    if (!this.isJumping) {
      this.isJumping = true;
      this.isSliding = false;
      this.vy = 14.5;
    }
  }

  slide() {
    if (!this.isSliding && !this.isJumping) {
      this.isSliding = true;
      this.slideTimer = 0.65;
    }
  }

  reset() {
    this.lane = 1;
    this.targetX = 0;
    this.y = 0;
    this.z = 0;
    this.vy = 0;
    this.isJumping = false;
    this.isSliding = false;
    this.slideTimer = 0;
    this.shieldActive = false;
    this.shieldMesh.visible = false;
    this.group.position.set(0, 0, 0);
    this.group.rotation.set(0, 0, 0);
    this.group.scale.set(1, 1, 1);
  }

  update(dt, speed) {
    // Move straight forward along -Z
    this.z -= speed * dt;
    this.group.position.z = this.z;

    // Smooth lane switching
    const dx = this.targetX - this.group.position.x;
    this.group.position.x += dx * Math.min(1, dt * 12);
    this.group.rotation.z = -dx * 0.08;
    this.group.rotation.x = this.isSliding ? 0.35 : 0.08;

    // Jump physics
    if (this.isJumping) {
      this.y += this.vy * dt;
      this.vy -= 36 * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.isJumping = false;
      }
    }
    this.group.position.y = this.y;

    // Slide crouch
    if (this.isSliding) {
      this.slideTimer -= dt;
      this.group.scale.y = THREE.MathUtils.lerp(this.group.scale.y, 0.54, dt * 15);
      if (this.slideTimer <= 0) this.isSliding = false;
    } else {
      this.group.scale.y = THREE.MathUtils.lerp(this.group.scale.y, 1, dt * 12);
    }

    // Running stride
    this.animTime += dt * (speed * 0.55);
    const swing = this.isJumping ? 0.45 : Math.sin(this.animTime) * 0.72;
    this.legL.rotation.x = swing;
    this.legR.rotation.x = -swing;
    this.armL.rotation.x = -swing * 0.85;
    this.armR.rotation.x = swing * 0.5 - 0.35;

    this.cloak.rotation.x = 0.28 + Math.sin(this.animTime * 1.4) * 0.18;
    this.scarfTail.rotation.x = 0.55 + Math.cos(this.animTime * 1.6) * 0.28;

    this.shieldMesh.visible = this.shieldActive;
    if (this.shieldActive) this.shieldMesh.rotation.y += dt * 2;
  }
}