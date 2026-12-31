import * as THREE from 'three';

/**
 * 5x7 pixel-grid bitmap definitions for large vintage marquee digits (2, 0, 6, 7).
 */
const DIGIT_GRIDS: Record<string, string[]> = {
  '2': [
    '01110',
    '10001',
    '00001',
    '00110',
    '01000',
    '10000',
    '11111',
  ],
  '0': [
    '01110',
    '10001',
    '10001',
    '10001',
    '10001',
    '10001',
    '01110',
  ],
  '6': [
    '01110',
    '10000',
    '10000',
    '11110',
    '10001',
    '10001',
    '01110',
  ],
  '7': [
    '11111',
    '00001',
    '00010',
    '00100',
    '00100',
    '01000',
    '01000',
  ],
};

function createSoftHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 64, 8, 128, 64, 120);
  grad.addColorStop(0, 'rgba(255, 215, 100, 0.62)');
  grad.addColorStop(0.45, 'rgba(255, 175, 60, 0.26)');
  grad.addColorStop(1, 'rgba(255, 150, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class MarqueeYearDisplay {
  public readonly group = new THREE.Group();
  public readonly signHitTargets: THREE.Object3D[] = [];
  private digitsGroup = new THREE.Group();
  private currentYear: '2026' | '2027' = '2026';
  private bulbMeshes: THREE.InstancedMesh[] = [];
  private bulbBaseMatrices: THREE.Matrix4[][] = [];
  private marqueeGlowLight: THREE.PointLight;
  private backHaloMesh: THREE.Mesh;

  private signCanvas: HTMLCanvasElement;
  private signTexture: THREE.CanvasTexture;
  private signText = 'Our Little World ♥';

  private transitionScale = 1;

  constructor() {
    this.group.position.set(0, 0, -4.5);

    // Snowy illuminated stage platform under the giant numbers
    const baseGeo = new THREE.CylinderGeometry(6.1, 6.6, 0.36, 36);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0xe2eeff,
      roughness: 0.82,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = 0.18;
    baseMesh.receiveShadow = true;
    this.group.add(baseMesh);

    // Warm radiant aura halo behind the giant 2026 / 2027 numbers so they pop prominently!
    const haloMat = new THREE.MeshBasicMaterial({
      map: createSoftHaloTexture(),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.backHaloMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 5.4), haloMat);
    this.backHaloMesh.position.set(0, 2.05, -0.35);
    this.group.add(this.backHaloMesh);

    this.group.add(this.digitsGroup);

    // Strong warm marquee light illuminating the snow & stage in front of the numbers
    this.marqueeGlowLight = new THREE.PointLight(0xffca58, 6.2, 22, 1.35);
    this.marqueeGlowLight.position.set(0, 2.5, 2.1);
    this.group.add(this.marqueeGlowLight);

    // Customizable hanging wooden sign above the marquee numbers
    this.signCanvas = document.createElement('canvas');
    this.signCanvas.width = 1024;
    this.signCanvas.height = 256;
    this.signTexture = new THREE.CanvasTexture(this.signCanvas);
    this.signTexture.colorSpace = THREE.SRGBColorSpace;

    this.buildWoodenSignStructure();
    this.renderSignCanvas();
    this.buildDigits('2026');
  }

  private buildWoodenSignStructure(): void {
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x633d22,
      roughness: 0.85,
    });
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.9,
    });

    // Two rustic timber posts framing the giant marquee year
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.18, 5.55, 12),
        woodMat
      );
      post.position.set(side * 5.25, 2.77, -0.2);
      post.castShadow = true;
      this.group.add(post);
    }

    // Crossbeam
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 10.9, 12),
      woodMat
    );
    beam.rotation.z = Math.PI / 2;
    beam.position.set(0, 5.4, -0.2);
    beam.castShadow = true;
    this.group.add(beam);

    // Hanging Wooden Sign Board
    const boardGroup = new THREE.Group();
    boardGroup.position.set(0, 4.86, 0.18);

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 1.18, 0.18),
      woodMat
    );
    backing.castShadow = true;
    boardGroup.add(backing);

    const frontFace = new THREE.Mesh(
      new THREE.PlaneGeometry(5.22, 1.02),
      new THREE.MeshStandardMaterial({
        map: this.signTexture,
        roughness: 0.55,
        emissive: 0xffe4b5,
        emissiveMap: this.signTexture,
        emissiveIntensity: 0.52,
      })
    );
    frontFace.position.z = 0.096;
    boardGroup.add(frontFace);
    this.signHitTargets.push(backing, frontFace);

    // Snowdrift resting on top of the wooden sign
    const snowTop = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.12, 5.18, 8, 16),
      snowCapMat
    );
    snowTop.rotation.z = Math.PI / 2;
    snowTop.position.set(0, 0.61, 0.02);
    boardGroup.add(snowTop);

    // Bright glowing fairy bulbs trimming the sign
    const signBulbGeo = new THREE.SphereGeometry(0.068, 10, 10);
    const signBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff7cc });
    for (let i = -5; i <= 5; i++) {
      const b = new THREE.Mesh(signBulbGeo, signBulbMat);
      b.position.set(i * 0.47, -0.59, 0.11);
      boardGroup.add(b);
    }

    this.group.add(boardGroup);
  }

  public setSignText(text: string): void {
    const next = text.trim() || 'Our Little World ♥';
    if (next === this.signText) return;
    this.signText = next;
    this.renderSignCanvas();
  }

  private renderSignCanvas(): void {
    const ctx = this.signCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.signCanvas.width;
    const h = this.signCanvas.height;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#784a2a');
    grad.addColorStop(0.5, '#613a20');
    grad.addColorStop(1, '#4e2e18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 232, 188, 0.1)';
    ctx.lineWidth = 3;
    for (let y = 18; y < h; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + 6, w * 0.7, y - 6, w, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.8)';
    ctx.lineWidth = 7;
    ctx.strokeRect(16, 16, w - 32, h - 32);

    ctx.save();
    ctx.font = '700 74px "Mali", "Noto Sans Thai", "Quicksand", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(251, 191, 36, 0.98)';
    ctx.shadowBlur = 28;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.signText, w / 2, h / 2 + 4, w - 80);
    ctx.restore();

    this.signTexture.needsUpdate = true;
  }

  public setYear(year: '2026' | '2027'): void {
    if (this.currentYear === year) return;
    this.currentYear = year;
    this.buildDigits(year);
    this.transitionScale = 1.28;
    this.marqueeGlowLight.intensity = 9.0;
    this.marqueeGlowLight.color.set(0xffe57f);
    this.backHaloMesh.scale.setScalar(1.18);
  }

  private buildDigits(yearStr: '2026' | '2027'): void {
    while (this.digitsGroup.children.length > 0) {
      const child = this.digitsGroup.children[0];
      this.digitsGroup.remove(child);
    }
    this.bulbMeshes = [];
    this.bulbBaseMatrices = [];

    const is2027 = yearStr === '2027';

    // Rich golden side bezel casing
    const bezelMat = new THREE.MeshStandardMaterial({
      color: is2027 ? 0xf59e0b : 0xd97706,
      roughness: 0.35,
      metalness: 0.5,
      emissive: is2027 ? 0xb45309 : 0x92400e,
      emissiveIntensity: 0.65,
    });

    // Radiant illuminated glowing marquee front channel face!
    const litFaceMat = new THREE.MeshStandardMaterial({
      color: is2027 ? 0xfff3b0 : 0xffd166,
      emissive: is2027 ? 0xffd000 : 0xffa800,
      emissiveIntensity: is2027 ? 1.85 : 1.35,
      roughness: 0.2,
    });

    // Ultra-bright pure warm-white glowing marquee bulbs!
    const bulbGeo = new THREE.SphereGeometry(0.086, 12, 12);
    const bulbMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });

    const cellSize = 0.39;
    const digitWidth = 5 * cellSize;
    const digitSpacing = 0.52;
    const totalWidth = 4 * digitWidth + 3 * digitSpacing;
    const startX = -totalWidth / 2 + cellSize / 2;

    const chars = yearStr.split('');
    const bulbPositions: THREE.Vector3[] = [];

    chars.forEach((ch, dIdx) => {
      const grid = DIGIT_GRIDS[ch] ?? DIGIT_GRIDS['0'];
      const digitOffsetX = startX + dIdx * (digitWidth + digitSpacing);

      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (grid[row][col] !== '1') continue;

          const x = digitOffsetX + col * cellSize;
          const y = 0.64 + (6 - row) * cellSize;

          // Warm golden outer bezel box
          const bezelBox = new THREE.Mesh(
            new THREE.BoxGeometry(cellSize * 1.02, cellSize * 1.02, 0.38),
            bezelMat
          );
          bezelBox.position.set(x, y, -0.02);
          bezelBox.castShadow = true;
          this.digitsGroup.add(bezelBox);

          // Bright glowing golden-amber front channel plate
          const litPlate = new THREE.Mesh(
            new THREE.BoxGeometry(cellSize * 0.92, cellSize * 0.92, 0.14),
            litFaceMat
          );
          litPlate.position.set(x, y, 0.14);
          this.digitsGroup.add(litPlate);

          // 4 large luminous marquee bulbs per lit cell
          const subOffsets = [
            [-0.092, -0.092],
            [0.092, -0.092],
            [-0.092, 0.092],
            [0.092, 0.092],
          ];
          for (const [ox, oy] of subOffsets) {
            bulbPositions.push(new THREE.Vector3(x + ox, y + oy, 0.23));
          }
        }
      }
    });

    const instanced = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbPositions.length);
    const baseMatrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    bulbPositions.forEach((pos, idx) => {
      dummy.position.copy(pos);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      instanced.setMatrixAt(idx, dummy.matrix);
      baseMatrices.push(dummy.matrix.clone());
    });

    instanced.instanceMatrix.needsUpdate = true;
    this.digitsGroup.add(instanced);
    this.bulbMeshes.push(instanced);
    this.bulbBaseMatrices.push(baseMatrices);
  }

  public update(elapsedSec: number, dt: number): void {
    if (this.transitionScale > 1.001) {
      this.transitionScale = THREE.MathUtils.lerp(this.transitionScale, 1, Math.min(1, dt * 4.5));
      this.digitsGroup.scale.setScalar(this.transitionScale);
    }

    const baseIntensity = this.currentYear === '2027' ? 7.8 : 6.0;
    this.marqueeGlowLight.intensity = baseIntensity + Math.sin(elapsedSec * 3.5) * 0.45;

    const haloPulse = (this.currentYear === '2027' ? 1.15 : 1.0) + Math.sin(elapsedSec * 2.4) * 0.04;
    this.backHaloMesh.scale.set(haloPulse, haloPulse, 1);

    // Sparkling marquee bulb chase wave
    const dummy = new THREE.Object3D();
    const pos = new THREE.Vector3();
    this.bulbMeshes.forEach((mesh, mIdx) => {
      const bases = this.bulbBaseMatrices[mIdx];
      for (let i = 0; i < bases.length; i++) {
        pos.setFromMatrixPosition(bases[i]);
        const twinkle = 0.9 + 0.25 * Math.sin(elapsedSec * 5.0 + i * 0.42);
        dummy.position.copy(pos);
        dummy.scale.setScalar(twinkle);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
}
