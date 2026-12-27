class WinterWorld {
  constructor(scene, laneWidth) {
    this.scene = scene;
    this.laneWidth = laneWidth;
    this.pathChunks = [];
    this.trees = [];
    this.lanterns = [];
    this.obstacles = [];
    this.collectibles = [];
    this.nextSpawnZ = -40;
    this.finishZ = -1200; // 600m in game distance (distance = -z * 0.5)

    this.setupLighting();
    this.setupGround();
    this.loadPhotoTree();
    this.setupLanterns();
    this.setupSnow();
    this.setupFinishRibbon();
  }

  setupLighting() {
    this.scene.background = new THREE.Color(0x132238);
    this.scene.fog = new THREE.FogExp2(0x162740, 0.013);

    const hemi = new THREE.HemisphereLight(0xc2dcff, 0x2d3a4d, 1.15);
    this.scene.add(hemi);

    this.moonLight = new THREE.DirectionalLight(0xedf4ff, 1.75);
    this.moonLight.position.set(20, 40, -20);
    this.moonLight.castShadow = true;
    this.scene.add(this.moonLight);
  }

  setupGround() {
    const chunkLen = 40;
    const roadWidth = this.laneWidth * 3 + 2.2;

    // 1. Old irregular flagstone color texture (Albedo)
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // 2. Matching bump map for deep cracks and rough stone faces
    const b = document.createElement('canvas');
    b.width = 512;
    b.height = 512;
    const bctx = b.getContext('2d');

    ctx.fillStyle = '#181a17';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#0a0a0a';
    bctx.fillRect(0, 0, 512, 512);

    const rows = 9;
    const rowH = 512 / rows;

    for (let r = 0; r < rows; r++) {
      let x = -20;
      const yBase = r * rowH;

      while (x < 520) {
        const w = 52 + Math.random() * 58;
        const h = rowH - (6 + Math.random() * 6);
        const yOff = (Math.random() - 0.5) * 8;
        const j = () => (Math.random() - 0.5) * 9;
        const pts = [
          [x + 4 + j(), yBase + 4 + yOff + j()],
          [x + w - 4 + j(), yBase + 4 + yOff + j()],
          [x + w - 4 + j(), yBase + h + yOff + j()],
          [x + 4 + j(), yBase + h + yOff + j()]
        ];

        const base = 62 + Math.floor(Math.random() * 38);
        const warm = Math.floor(Math.random() * 18) - 4;
        const green = Math.floor(Math.random() * 10);
        ctx.fillStyle = `rgb(${base + warm}, ${base + green}, ${base - Math.floor(warm * 0.4)})`;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        pts.slice(1).forEach((p) => ctx.lineTo(p[0], p[1]));
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(15, 16, 18, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const bh = 160 + Math.floor(Math.random() * 75);
        bctx.fillStyle = `rgb(${bh}, ${bh}, ${bh})`;
        bctx.beginPath();
        bctx.moveTo(pts[0][0], pts[0][1]);
        pts.slice(1).forEach((p) => bctx.lineTo(p[0], p[1]));
        bctx.closePath();
        bctx.fill();

        if (Math.random() < 0.28) {
          ctx.fillStyle = 'rgba(215, 228, 242, 0.26)';
          ctx.fillRect(x, yBase + yOff, w * (0.4 + Math.random() * 0.4), 10 + Math.random() * 10);
        }
        x += w + 3 + Math.random() * 5;
      }
    }

    const leftGrad = ctx.createLinearGradient(0, 0, 70, 0);
    leftGrad.addColorStop(0, 'rgba(210, 225, 242, 0.72)');
    leftGrad.addColorStop(1, 'rgba(210, 225, 242, 0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, 70, 512);

    const rightGrad = ctx.createLinearGradient(512, 0, 442, 0);
    rightGrad.addColorStop(0, 'rgba(210, 225, 242, 0.72)');
    rightGrad.addColorStop(1, 'rgba(210, 225, 242, 0)');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(442, 0, 70, 512);

    const pathTex = new THREE.CanvasTexture(c);
    pathTex.wrapS = THREE.RepeatWrapping;
    pathTex.wrapT = THREE.RepeatWrapping;
    pathTex.repeat.set(1, 3);

    const bumpTex = new THREE.CanvasTexture(b);
    bumpTex.wrapS = THREE.RepeatWrapping;
    bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(1, 3);

    const pathMat = new THREE.MeshStandardMaterial({
      map: pathTex,
      bumpMap: bumpTex,
      bumpScale: 0.2,
      roughness: 0.94,
      metalness: 0.04
    });

    // 3. Textured Winter Snow Ground for the forest floor
    const sc = document.createElement('canvas');
    sc.width = 512;
    sc.height = 512;
    const sctx = sc.getContext('2d');
    sctx.fillStyle = '#c9d8eb';
    sctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 180; i++) {
      const rx = Math.random() * 512;
      const ry = Math.random() * 512;
      const r = 18 + Math.random() * 55;
      const grad = sctx.createRadialGradient(rx, ry, 2, rx, ry, r);
      const bright = Math.random() > 0.45;
      grad.addColorStop(0, bright ? 'rgba(245, 250, 255, 0.45)' : 'rgba(130, 155, 185, 0.3)');
      grad.addColorStop(1, 'rgba(200, 216, 235, 0)');
      sctx.fillStyle = grad;
      sctx.beginPath();
      sctx.arc(rx, ry, r, 0, Math.PI * 2);
      sctx.fill();
    }
    const snowTex = new THREE.CanvasTexture(sc);
    snowTex.wrapS = THREE.RepeatWrapping;
    snowTex.wrapT = THREE.RepeatWrapping;
    snowTex.repeat.set(6, 4);

    const snowFloorMat = new THREE.MeshStandardMaterial({
      map: snowTex,
      roughness: 0.92,
      metalness: 0.02
    });

    const snowMoundMat = new THREE.MeshStandardMaterial({
      color: 0xdbe7f5,
      roughness: 0.9
    });

    const borderStoneMat = new THREE.MeshStandardMaterial({
      color: 0x3f4144,
      roughness: 0.98
    });

    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group();

      const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, chunkLen), snowFloorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.06;
      floor.receiveShadow = true;
      g.add(floor);

      const path = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, chunkLen), pathMat);
      path.rotation.x = -Math.PI / 2;
      path.receiveShadow = true;
      g.add(path);

      [-1, 1].forEach((side) => {
        for (let z = -chunkLen / 2 + 1.5; z < chunkLen / 2; z += 2.8 + Math.random() * 1.4) {
          const rock = new THREE.Mesh(
            new THREE.BoxGeometry(0.7 + Math.random() * 0.45, 0.22 + Math.random() * 0.2, 1.1 + Math.random() * 0.9),
            borderStoneMat
          );
          rock.position.set(side * (roadWidth / 2 + 0.1 + (Math.random() - 0.5) * 0.25), 0.08, z);
          rock.rotation.y = (Math.random() - 0.5) * 0.35;
          rock.receiveShadow = true;
          g.add(rock);
        }

        for (let z = -chunkLen / 2 + 4; z < chunkLen / 2; z += 9 + Math.random() * 5) {
          const mound = new THREE.Mesh(
            new THREE.SphereGeometry(2.6 + Math.random() * 2.4, 12, 8),
            snowMoundMat
          );
          mound.scale.set(1.4, 0.32, 1.2);
          mound.position.set(side * (roadWidth / 2 + 3.5 + Math.random() * 10), -0.1, z);
          mound.receiveShadow = true;
          g.add(mound);
        }
      });

      g.position.z = -i * chunkLen + 20;
      this.scene.add(g);
      this.pathChunks.push(g);
    }
  }

  setupFinishRibbon() {
    this.finishGroup = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.9 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd56b,
      emissive: 0xd49b24,
      emissiveIntensity: 0.7
    });

    // Two side posts with glowing golden tops
    [-1, 1].forEach((side) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 4.6, 8), postMat);
      post.position.set(side * 6.0, 2.3, 0);
      this.finishGroup.add(post);

      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), goldMat);
      orb.position.set(side * 6.0, 4.85, 0);
      this.finishGroup.add(orb);
    });

    // Red & Gold Finish Ribbon stretched across the road
    const rc = document.createElement('canvas');
    rc.width = 512;
    rc.height = 64;
    const rctx = rc.getContext('2d');
    rctx.fillStyle = '#9e1b22';
    rctx.fillRect(0, 0, 512, 64);
    rctx.fillStyle = '#ffd56b';
    rctx.fillRect(0, 6, 512, 6);
    rctx.fillRect(0, 52, 512, 6);
    rctx.font = 'bold 28px Georgia, serif';
    rctx.textAlign = 'center';
    rctx.textBaseline = 'middle';
    rctx.fillText('FINISH', 256, 33);

    const ribbonTex = new THREE.CanvasTexture(rc);
    const ribbonMat = new THREE.MeshStandardMaterial({
      map: ribbonTex,
      emissive: 0x5c1115,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide
    });

    this.finishRibbon = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 1.05), ribbonMat);
    this.finishRibbon.position.set(0, 1.65, 0);
    this.finishGroup.add(this.finishRibbon);

    // Subtle hanging overhead banner
    this.overheadBanner = new THREE.Mesh(new THREE.PlaneGeometry(12.0, 1.15), ribbonMat);
    this.overheadBanner.position.set(0, 4.35, 0);
    this.finishGroup.add(this.overheadBanner);

    this.finishGroup.position.set(0, 0, this.finishZ);
    this.scene.add(this.finishGroup);
  }

  loadPhotoTree() {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = 'textures/tree.png';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const brightness = d[i] + d[i + 1] + d[i + 2];
        if (brightness < 45) {
          d[i + 3] = 0;
        } else if (brightness < 90) {
          d[i + 3] = Math.floor(((brightness - 45) / 45) * 255);
        }
      }
      ctx.putImageData(imgData, 0, 0);

      const tex = new THREE.CanvasTexture(canvas);
      this.treeMat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.9,
        metalness: 0.0
      });

      this.populateForest();
    };
  }

  createBillboardTree() {
    const tree = new THREE.Group();
    const planeGeo = new THREE.PlaneGeometry(12, 15);

    const p1 = new THREE.Mesh(planeGeo, this.treeMat);
    p1.position.y = 6.9;
    tree.add(p1);

    const p2 = new THREE.Mesh(planeGeo, this.treeMat);
    p2.position.y = 6.9;
    p2.rotation.y = Math.PI / 2;
    tree.add(p2);

    return tree;
  }

  populateForest() {
    for (let i = 0; i < 64; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const isBackRow = i % 4 >= 2;
      const tree = this.createBillboardTree();
      const scale = 0.85 + Math.random() * 0.55;
      tree.scale.setScalar(scale);
      tree.position.set(
        side * (isBackRow ? 14 + Math.random() * 8 : 8.2 + Math.random() * 2.8),
        0,
        -i * 3.4
      );
      tree.rotation.y = Math.random() * Math.PI;
      this.scene.add(tree);
      this.trees.push(tree);
    }
  }

  setupLanterns() {
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e252b, metalness: 0.5, roughness: 0.5 });
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const group = new THREE.Group();

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.8, 6), ironMat);
      post.position.y = 1.9;
      group.add(post);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.08), ironMat);
      arm.position.set(0.4, 3.65, 0);
      group.add(arm);

      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.45, 0.3),
        new THREE.MeshBasicMaterial({ color: 0xffd27d })
      );
      glass.position.set(0.75, 3.35, 0);
      group.add(glass);

      const light = new THREE.PointLight(0xffcb66, 0.9, 10);
      light.position.set(0.75, 3.35, 0);
      group.add(light);

      group.position.set(side * (this.laneWidth * 1.5 + 1.1), 0, -i * 18);
      if (side === 1) group.rotation.y = Math.PI;
      this.scene.add(group);
      this.lanterns.push(group);
    }
  }

  setupSnow() {
    const count = 1100;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 48;
      pos[i * 3 + 1] = Math.random() * 24;
      pos[i * 3 + 2] = -Math.random() * 110;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.85 });
    this.snow = new THREE.Points(geo, mat);
    this.scene.add(this.snow);
  }

  createCoin(x, z) {
    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16),
      new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        emissive: 0xc48b11,
        emissiveIntensity: 0.65,
        metalness: 0.8,
        roughness: 0.2
      })
    );
    coin.rotation.x = Math.PI / 2;
    coin.position.set(x, 1.15, z);
    coin.userData = { type: 'coin' };
    this.scene.add(coin);
    this.collectibles.push(coin);
  }

  createGift(x, z) {
    const gift = new THREE.Group();
    const isRed = Math.random() > 0.45;
    const boxColor = isRed ? 0xb51f29 : 0x1d6b3b;

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.95, 0.95),
      new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.45, metalness: 0.1 })
    );
    gift.add(box);

    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xffd56b,
      emissive: 0xa67c1f,
      emissiveIntensity: 0.35,
      metalness: 0.6,
      roughness: 0.25
    });

    const r1 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.98, 0.18), ribbonMat);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.98, 1.0), ribbonMat);
    gift.add(r1, r2);

    const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), ribbonMat);
    bow.position.y = 0.6;
    gift.add(bow);

    gift.position.set(x, 0.85, z);
    gift.userData = { type: 'gift' };
    this.scene.add(gift);
    this.collectibles.push(gift);
  }

  createMagnet(x, z) {
    const magnet = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xff4d6d,
      emissive: 0xb51f3e,
      emissiveIntensity: 0.55,
      metalness: 0.4,
      roughness: 0.3
    });

    const tipMat = new THREE.MeshStandardMaterial({
      color: 0xe6eef5,
      emissive: 0x7ea8be,
      emissiveIntensity: 0.3,
      metalness: 0.85,
      roughness: 0.2
    });

    // U-shaped arc
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.11, 10, 20, Math.PI),
      bodyMat
    );
    arc.rotation.z = Math.PI;
    magnet.add(arc);

    // Silver magnet tips
    [-0.36, 0.36].forEach((tx) => {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.22), tipMat);
      tip.position.set(tx, 0.12, 0);
      magnet.add(tip);
    });

    magnet.position.set(x, 1.15, z);
    magnet.userData = { type: 'magnet' };
    this.scene.add(magnet);
    this.collectibles.push(magnet);
  }

  spawnWaveAt(z) {
    // Keep the finish ribbon area clear
    if (z <= this.finishZ + 20) return;

    const lane = Math.floor(Math.random() * 3);
    const x = (lane - 1) * this.laneWidth;
    const roll = Math.random();

    if (roll < 0.32) {
      // Low fallen log (jump over)
      const log = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.58, 2.6, 10),
        new THREE.MeshStandardMaterial({ color: 0x472f1d, roughness: 0.95 })
      );
      log.rotation.z = Math.PI / 2;
      log.position.set(x, 0.52, z);
      log.userData = { type: 'low', lane };
      this.scene.add(log);
      this.obstacles.push(log);

      // Put a coin trail in a safe lane beside the obstacle!
      const safeLane = (lane + 1) % 3;
      const sx = (safeLane - 1) * this.laneWidth;
      for (let i = 0; i < 3; i++) this.createCoin(sx, z - i * 3.0);
    } else if (roll < 0.52) {
      // Overhead branch (slide under)
      const branch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.34, 3.0, 9),
        new THREE.MeshStandardMaterial({ color: 0x2a1d13, roughness: 0.9 })
      );
      branch.rotation.z = Math.PI / 2;
      branch.position.set(x, 2.0, z);
      branch.userData = { type: 'high', lane };
      this.scene.add(branch);
      this.obstacles.push(branch);
    } else if (roll < 0.68) {
      // Wrapped Christmas Gift Box!
      this.createGift(x, z);
    } else if (roll < 0.74) {
      // Shield power-up
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({ color: 0x62d9ff, emissive: 0x62d9ff, emissiveIntensity: 0.85 })
      );
      mesh.position.set(x, 1.15, z);
      mesh.userData = { type: 'shield', lane };
      this.scene.add(mesh);
      this.collectibles.push(mesh);
    } else if (roll < 0.80) {
      // Magnet power-up
      this.createMagnet(x, z);
    } else {
      // Long row of 4–5 golden coins
      const count = 4 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i++) {
        this.createCoin(x, z - i * 2.8);
      }
    }
  }

  clearDynamic() {
    this.obstacles.forEach((o) => this.scene.remove(o));
    this.collectibles.forEach((c) => this.scene.remove(c));
    this.obstacles = [];
    this.collectibles = [];
    this.nextSpawnZ = -40;

    this.pathChunks.forEach((g, i) => { g.position.z = -i * 40 + 20; });
    this.trees.forEach((t, i) => { t.position.z = -i * 3.4; });
    this.lanterns.forEach((l, i) => { l.position.z = -i * 18; });
    this.snow.position.z = 0;

    if (this.finishRibbon) this.finishRibbon.visible = true;
    this.finishGroup.position.z = this.finishZ;
  }

  update(dt, speed, playerZ, frozen) {
    this.moonLight.position.z = playerZ - 20;
    this.snow.position.z = playerZ;

    const pos = this.snow.geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] -= 5.2 * dt;
      if (pos[i + 1] < 0) pos[i + 1] = 24;
    }
    this.snow.geometry.attributes.position.needsUpdate = true;

    if (frozen) return;

    const chunkLen = 40;
    const totalLen = this.pathChunks.length * chunkLen;
    this.pathChunks.forEach((g) => {
      while (g.position.z > playerZ + chunkLen) g.position.z -= totalLen;
      while (g.position.z < playerZ - totalLen + chunkLen) g.position.z += totalLen;
    });

    this.trees.forEach((t) => {
      while (t.position.z > playerZ + 20) t.position.z -= 217.6;
    });

    this.lanterns.forEach((l) => {
      while (l.position.z > playerZ + 20) l.position.z -= 216;
    });

    while (this.nextSpawnZ > playerZ - 125) {
      this.spawnWaveAt(this.nextSpawnZ);
      this.nextSpawnZ -= Math.max(15, 24 - speed * 0.16);
    }

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      if (this.obstacles[i].position.z > playerZ + 12) {
        this.scene.remove(this.obstacles[i]);
        this.obstacles.splice(i, 1);
      }
    }

    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      if (c.userData.type === 'coin') {
        c.rotation.z += dt * 4;
      } else {
        c.rotation.y += dt * 2.5;
      }
      if (c.position.z > playerZ + 12) {
        this.scene.remove(c);
        this.collectibles.splice(i, 1);
      }
    }
  }
}