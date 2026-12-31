import * as THREE from 'three';

type BurstStyle = 'peony' | 'heart' | 'willow' | 'ring' | 'rainbow';

interface AscendingRocket {
  head: THREE.Mesh;
  trail: THREE.Points;
  trailHistory: THREE.Vector3[];
  x: number;
  y: number;
  z: number;
  vx: number;
  targetY: number;
  vy: number;
  paletteIndex: number;
  style: BurstStyle;
}

interface FireworkBurst {
  points: THREE.Points;
  velocities: Float32Array;
  age: number;
  maxAge: number;
  gravity: number;
  dragFactor: number;
  twinkle: boolean;
  baseSize: number;
}

/**
 * Pure, deeply-saturated vivid neon & jewel palettes (zero white washout!).
 * With toneMapped: false, every hue renders rich and vibrant against the midnight sky!
 */
const FIREWORK_PALETTES = [
  [0xff0055, 0xff2a85, 0xff66b3, 0xffbe0b], // Vivid Ruby Rose & Hot Pink
  [0x00e5ff, 0x00b4d8, 0x2979ff, 0x00f5d4], // Electric Cyan & Sapphire Blue
  [0x00e676, 0x76ff03, 0x00f5d4, 0xffea00], // Neon Emerald, Lime & Mint
  [0xff9100, 0xff3d00, 0xffd600, 0xff006e], // Blazing Tangerine, Sunset Gold & Crimson
  [0xd500f9, 0xaa00ff, 0x651fff, 0xff4081], // Royal Neon Violet & Magenta
  [0xff1744, 0xff9100, 0xffea00, 0x00e676, 0x00e5ff, 0x2979ff, 0xd500f9], // Rainbow Carnival!
];

// Stratified horizontal sky zones so fireworks spread ALL ACROSS the entire sky!
const SKY_X_ZONES = [-14.5, -8.5, -3.2, 3.2, 8.5, 14.5];

let sharedGlowSprite: THREE.CanvasTexture | null = null;

function getGlowSpriteTexture(): THREE.CanvasTexture {
  if (sharedGlowSprite) return sharedGlowSprite;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  // Pure neutral radial glow so vertexColors maintain 100% vivid color saturation!
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.6, 'rgba(255, 255, 255, 0.38)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  sharedGlowSprite = new THREE.CanvasTexture(canvas);
  return sharedGlowSprite;
}

export class FireworksSystem {
  public readonly group = new THREE.Group();
  private rockets: AscendingRocket[] = [];
  private bursts: FireworkBurst[] = [];
  private skyFlashLight: THREE.PointLight;
  private autoLaunchActive = false;
  private nextLaunchTimer = 0;
  private launchCounter = 0;
  private onBurstSound?: () => void;

  constructor(onBurstSound?: () => void) {
    this.onBurstSound = onBurstSound;

    this.skyFlashLight = new THREE.PointLight(0xff4081, 0, 48, 1.2);
    this.skyFlashLight.position.set(0, 9, -7);
    this.group.add(this.skyFlashLight);
  }

  public setCelebrationActive(active: boolean): void {
    if (active && !this.autoLaunchActive) {
      this.autoLaunchActive = true;
      // Grand panoramic sky-wide opening salvo across left, mid-left, center, mid-right, and far-right!
      this.spawnExplosion(-12.5, 7.6, -10.5, 1, 'peony');
      this.spawnExplosion(-6.2, 8.8, -9.2, 5, 'rainbow');
      this.spawnExplosion(0, 8.2, -8.5, 0, 'heart');
      this.spawnExplosion(6.2, 8.9, -9.2, 2, 'ring');
      this.spawnExplosion(12.5, 7.5, -10.5, 4, 'peony');

      this.launchRocket(-9.5, 9.6, -10.0);
      this.launchRocket(4.5, 10.2, -9.5);
      this.launchRocket(10.5, 9.2, -10.2);
      this.nextLaunchTimer = 0.35;
    } else if (!active) {
      this.autoLaunchActive = false;
    }
  }

  public launchRocket(x?: number, targetY?: number, z?: number): void {
    // Cycle across all 6 sky sectors with random jitter so the ENTIRE sky is covered!
    const zoneBase = SKY_X_ZONES[this.launchCounter % SKY_X_ZONES.length];
    const rx = x ?? zoneBase + (Math.random() - 0.5) * 4.8;
    const ryTarget = targetY ?? 5.2 + Math.random() * 5.8;
    const rz = z ?? -6.2 - Math.random() * 6.8;

    const paletteIndex = this.launchCounter % FIREWORK_PALETTES.length;
    const styles: BurstStyle[] = ['rainbow', 'peony', 'heart', 'ring', 'willow', 'peony'];
    const style = styles[this.launchCounter % styles.length];
    this.launchCounter++;

    const palette = FIREWORK_PALETTES[paletteIndex];
    const rocketColor = palette[0];

    const sprite = getGlowSpriteTexture();
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 8, 8),
      new THREE.MeshBasicMaterial({ color: rocketColor, toneMapped: false })
    );
    head.position.set(rx, 0.5, rz);
    this.group.add(head);

    const trailLen = 14;
    const trailPos = new Float32Array(trailLen * 3);
    const trailHistory: THREE.Vector3[] = [];
    for (let i = 0; i < trailLen; i++) {
      trailHistory.push(new THREE.Vector3(rx, 0.5, rz));
      trailPos[i * 3] = rx;
      trailPos[i * 3 + 1] = 0.5;
      trailPos[i * 3 + 2] = rz;
    }

    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    const trailMat = new THREE.PointsMaterial({
      size: 0.45,
      map: sprite,
      color: rocketColor,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const trail = new THREE.Points(trailGeo, trailMat);
    this.group.add(trail);

    this.rockets.push({
      head,
      trail,
      trailHistory,
      x: rx,
      y: 0.5,
      z: rz,
      vx: (Math.random() - 0.5) * 1.1,
      targetY: ryTarget,
      vy: 9.2 + Math.random() * 3.4,
      paletteIndex,
      style,
    });
  }

  public spawnExplosion(
    cx: number,
    cy: number,
    cz: number,
    paletteIndex = 0,
    style: BurstStyle = 'peony'
  ): void {
    const palette =
      style === 'rainbow'
        ? FIREWORK_PALETTES[5]
        : FIREWORK_PALETTES[paletteIndex % FIREWORK_PALETTES.length];
    const sprite = getGlowSpriteTexture();
    const colorObj = new THREE.Color();

    // Colorful sky flash reflecting onto the snow
    this.skyFlashLight.position.set(cx, cy, cz + 2.5);
    this.skyFlashLight.color.setHex(palette[0]);
    this.skyFlashLight.intensity = 7.5;

    const coreCount = style === 'heart' ? 160 : 210;
    const positions = new Float32Array(coreCount * 3);
    const colors = new Float32Array(coreCount * 3);
    const velocities = new Float32Array(coreCount * 3);

    for (let i = 0; i < coreCount; i++) {
      positions[i * 3] = cx;
      positions[i * 3 + 1] = cy;
      positions[i * 3 + 2] = cz;

      if (style === 'heart') {
        const t = (i / coreCount) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy =
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t);
        const scale = 0.22 + (i % 3) * 0.025;
        velocities[i * 3] = hx * scale;
        velocities[i * 3 + 1] = hy * scale;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
      } else if (style === 'ring') {
        if (i < coreCount * 0.65) {
          const ang = (i / (coreCount * 0.65)) * Math.PI * 2;
          const spd = 4.6 + (Math.random() - 0.5) * 0.4;
          velocities[i * 3] = Math.cos(ang) * spd;
          velocities[i * 3 + 1] = Math.sin(ang) * spd * 0.65;
          velocities[i * 3 + 2] = Math.sin(ang) * spd * 0.55;
        } else {
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const spd = 1.8 + Math.random() * 1.6;
          velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
          velocities[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * spd;
          velocities[i * 3 + 2] = Math.cos(phi) * spd;
        }
      } else {
        const isInnerShell = i < coreCount * 0.3;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = isInnerShell
          ? 1.9 + Math.random() * 1.4
          : (style === 'willow' ? 3.8 : 4.4) + Math.random() * 2.2;

        velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        velocities[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * speed;
        velocities[i * 3 + 2] = Math.cos(phi) * speed;
      }

      const hex =
        style === 'heart'
          ? i % 3 === 0
            ? 0xffbe0b
            : i % 2 === 0
            ? 0xff0055
            : 0xff4081
          : palette[i % palette.length];

      colorObj.setHex(hex);
      colors[i * 3] = colorObj.r;
      colors[i * 3 + 1] = colorObj.g;
      colors[i * 3 + 2] = colorObj.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const baseSize = style === 'willow' ? 0.85 : 0.78;
    // NormalBlending + toneMapped: false keeps overlapping firework bursts 100% vividly colored without turning white!
    const material = new THREE.PointsMaterial({
      size: baseSize,
      map: sprite,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.NormalBlending,
      depthWrite: false,
      sizeAttenuation: true,
      toneMapped: false,
    });

    const points = new THREE.Points(geometry, material);
    this.group.add(points);

    this.bursts.push({
      points,
      velocities,
      age: 0,
      maxAge: style === 'willow' ? 3.1 : 2.55,
      gravity: style === 'heart' ? 0.85 : style === 'willow' ? 2.1 : 1.55,
      dragFactor: style === 'willow' ? 0.948 : 0.956,
      twinkle: true,
      baseSize,
    });

    this.onBurstSound?.();
  }

  public spawnLoveSparkles(x: number, y: number, z: number): void {
    const count = 44;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const palette = [0xff2a85, 0xff66b3, 0xffd600, 0x00e5ff];
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      positions[i * 3] = x + (Math.random() - 0.5) * 0.7;
      positions[i * 3 + 1] = y + Math.random() * 0.6;
      positions[i * 3 + 2] = z + (Math.random() - 0.5) * 0.7;

      const ang = Math.random() * Math.PI * 2;
      const spd = 0.7 + Math.random() * 1.2;
      velocities[i * 3] = Math.cos(ang) * spd;
      velocities[i * 3 + 1] = 1.2 + Math.random() * 1.5;
      velocities[i * 3 + 2] = Math.sin(ang) * spd;

      c.setHex(palette[i % palette.length]);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.56,
      map: getGlowSpriteTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.NormalBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const points = new THREE.Points(geometry, material);
    this.group.add(points);

    this.bursts.push({
      points,
      velocities,
      age: 0,
      maxAge: 1.8,
      gravity: 0.3,
      dragFactor: 0.96,
      twinkle: false,
      baseSize: 0.56,
    });
  }

  public update(dt: number): void {
    if (this.skyFlashLight.intensity > 0.01) {
      this.skyFlashLight.intensity = THREE.MathUtils.lerp(
        this.skyFlashLight.intensity,
        0,
        Math.min(1, dt * 6)
      );
    }

    if (this.autoLaunchActive) {
      this.nextLaunchTimer -= dt;
      if (this.nextLaunchTimer <= 0) {
        // Launch 2 to 3 rockets across different parts of the sky each wave!
        const volleyCount = 2 + (Math.random() < 0.5 ? 1 : 0);
        for (let k = 0; k < volleyCount; k++) {
          this.launchRocket();
        }
        this.nextLaunchTimer = 0.36 + Math.random() * 0.44;
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy = Math.max(4.8, r.vy - 2.0 * dt);
      r.head.position.set(r.x, r.y, r.z);

      r.trailHistory.pop();
      r.trailHistory.unshift(new THREE.Vector3(r.x, r.y, r.z));
      const trailAttr = r.trail.geometry.getAttribute('position') as THREE.BufferAttribute;
      const tArr = trailAttr.array as Float32Array;
      for (let j = 0; j < r.trailHistory.length; j++) {
        tArr[j * 3] = r.trailHistory[j].x + (Math.random() - 0.5) * 0.04;
        tArr[j * 3 + 1] = r.trailHistory[j].y;
        tArr[j * 3 + 2] = r.trailHistory[j].z;
      }
      trailAttr.needsUpdate = true;

      if (r.y >= r.targetY) {
        this.spawnExplosion(r.x, r.y, r.z, r.paletteIndex, r.style);
        this.group.remove(r.head);
        this.group.remove(r.trail);
        r.head.geometry.dispose();
        (r.head.material as THREE.Material).dispose();
        r.trail.geometry.dispose();
        (r.trail.material as THREE.Material).dispose();
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      if (b.age >= b.maxAge) {
        this.group.remove(b.points);
        b.points.geometry.dispose();
        (b.points.material as THREE.Material).dispose();
        this.bursts.splice(i, 1);
        continue;
      }

      const posAttr = b.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const drag = Math.pow(b.dragFactor, dt * 60);

      for (let p = 0; p < arr.length; p += 3) {
        b.velocities[p] *= drag;
        b.velocities[p + 1] = b.velocities[p + 1] * drag - b.gravity * dt;
        b.velocities[p + 2] *= drag;

        arr[p] += b.velocities[p] * dt;
        arr[p + 1] += b.velocities[p + 1] * dt;
        arr[p + 2] += b.velocities[p + 2] * dt;
      }
      posAttr.needsUpdate = true;

      const mat = b.points.material as THREE.PointsMaterial;
      const lifeRatio = b.age / b.maxAge;
      const shimmer =
        b.twinkle && lifeRatio > 0.42
          ? 0.85 + 0.2 * Math.sin(b.age * 34)
          : 1;
      mat.opacity = Math.max(0, (1 - Math.pow(lifeRatio, 1.85)) * shimmer);
      mat.size = b.baseSize * (1 - lifeRatio * 0.22);
    }
  }
}
