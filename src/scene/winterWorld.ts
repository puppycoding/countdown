import * as THREE from 'three';
import { createPlushCharacterRig, PlushCharacterRig } from '../characters/plushCharacters';
import { animatePlushCharacter } from '../animations/characterAnimator';
import { MarqueeYearDisplay } from './marqueeSign';
import { CampfireArea } from './campfireArea';
import { FishingArea } from './fishingArea';
import { FireworksSystem } from './fireworksSystem';
import { PlayerState, ScreenProjectedPlayer } from '../types/game';
import { WORLD_LANDMARKS } from '../activities/activityData';

export interface WinterWorldCallbacks {
  onSelfTransformChanged: (x: number, z: number, rotY: number, isMoving: boolean) => void;
  onProjectedOverlays: (overlays: ScreenProjectedPlayer[]) => void;
  onCampfireProximity: (weight01: number) => void;
  onFireworkSound: () => void;
  onLandmarkClicked?: (landmark: 'campfire' | 'fishing') => void;
  onSignClicked?: () => void;
}

export class WinterWorldEngine {
  private container: HTMLElement;
  private callbacks: WinterWorldCallbacks;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;

  private ambientLight: THREE.AmbientLight;
  private hemiLight: THREE.HemisphereLight;
  private moonLight: THREE.DirectionalLight;

  private marquee: MarqueeYearDisplay;
  private campfire: CampfireArea;
  private fishing: FishingArea;
  private fireworks: FireworksSystem;

  private snowPoints!: THREE.Points;
  private snowVelocities!: Float32Array;
  private snowMaterial!: THREE.PointsMaterial;

  private groundMesh!: THREE.Mesh;
  private walkTargetRing!: THREE.Mesh;
  private walkTargetRingAge = 99;

  private selfRig: PlushCharacterRig | null = null;
  private partnerRig: PlushCharacterRig | null = null;

  private selfState: PlayerState | null = null;
  private partnerState: PlayerState | null = null;

  // Smooth interpolated partner coordinates
  private partnerRenderPos = new THREE.Vector3(1.35, 0, 2.6);
  private partnerRenderRotY = 0;

  // Movement inputs
  private keysPressed = new Set<string>();
  private clickTarget: { x: number; z: number; targetRotY?: number } | null = null;
  private activeGroundPointerId: number | null = null;

  // Camera framing
  private cameraAngleOffset = 0;
  private cameraZoom = 1;
  private isNewYear2027 = false;
  private envBrightnessLerp = 0;

  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();

  private rafId: number | null = null;
  private clock = new THREE.Clock();
  private disposed = false;

  constructor(container: HTMLElement, callbacks: WinterWorldCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070f26);
    this.scene.fog = new THREE.FogExp2(0x091430, 0.024);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);
    this.camera.position.set(0, 4.9, 12.6);
    this.camera.lookAt(0, 1.8, -0.5);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // Required for Polaroid Keepsake Photo capture!
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    container.appendChild(this.renderer.domElement);

    // Cozy Romantic Winter Night Lighting
    this.ambientLight = new THREE.AmbientLight(0x64748b, 0.65);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x1e293b, 0.85);
    this.scene.add(this.hemiLight);

    this.moonLight = new THREE.DirectionalLight(0xc7d2fe, 1.15);
    this.moonLight.position.set(8, 16, 10);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.set(1024, 1024);
    this.moonLight.shadow.camera.near = 1;
    this.moonLight.shadow.camera.far = 45;
    const d = 14;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.scene.add(this.moonLight);

    // Build World Landmarks & Atmosphere
    this.buildSkyStarsAndAurora();
    this.buildSnowTerrain();
    this.buildPineForestAndDecorations();
    this.buildFairyLightGarlands();
    this.buildSnowfallParticles();

    this.marquee = new MarqueeYearDisplay();
    this.scene.add(this.marquee.group);

    this.campfire = new CampfireArea();
    this.scene.add(this.campfire.group);

    this.fishing = new FishingArea();
    this.scene.add(this.fishing.group);

    this.fireworks = new FireworksSystem(() => {
      this.callbacks.onFireworkSound();
    });
    this.scene.add(this.fireworks.group);

    this.bindEvents();
    this.startLoop();
  }

  private buildSkyStarsAndAurora(): void {
    // Twinkling winter starfield
    const starCount = 420;
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const palette = [new THREE.Color(0xffffff), new THREE.Color(0xfef08a), new THREE.Color(0xbae6fd), new THREE.Color(0xfbcfe8)];

    for (let i = 0; i < starCount; i++) {
      const r = 42 + Math.random() * 25;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = Math.max(4, r * Math.cos(phi));
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 8;

      const c = palette[i % palette.length];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.35,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
    });
    this.scene.add(new THREE.Points(starGeo, starMat));

    // Soft pastel purple & icy blue aurora ribbon in the night sky
    const auroraCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-26, 15, -28),
      new THREE.Vector3(-9, 17.5, -25),
      new THREE.Vector3(8, 15.5, -27),
      new THREE.Vector3(26, 18, -24),
    ]);
    const auroraGeo = new THREE.TubeGeometry(auroraCurve, 40, 2.2, 8, false);
    auroraGeo.scale(1, 1.8, 0.2);
    const auroraMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.scene.add(new THREE.Mesh(auroraGeo, auroraMat));
  }

  private buildSnowTerrain(): void {
    const groundGeo = new THREE.CircleGeometry(34, 64);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xe2eeff,
      roughness: 0.88,
      metalness: 0.04,
    });
    this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    // Gentle surrounding snowy hills outside the playable clearing
    const hillMat = new THREE.MeshStandardMaterial({
      color: 0xd8e8ff,
      roughness: 0.92,
    });
    const hills = [
      { x: -15, z: -13, r: 9, h: 0.34 },
      { x: 0, z: -16, r: 12, h: 0.32 },
      { x: 15, z: -12, r: 9.5, h: 0.35 },
      { x: -17, z: 3, r: 8, h: 0.28 },
      { x: 17, z: 4, r: 8.5, h: 0.28 },
    ];
    for (const h of hills) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(h.r, 24, 16), hillMat);
      mesh.scale.set(1.2, h.h, 1);
      mesh.position.set(h.x, -0.4, h.z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }

    // Tap/click-to-walk glowing snow target indicator
    this.walkTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.34, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      })
    );
    this.walkTargetRing.rotation.x = -Math.PI / 2;
    this.walkTargetRing.position.y = 0.04;
    this.scene.add(this.walkTargetRing);
  }

  private createSnowPineTree(scale = 1, hasOrnaments = false): THREE.Group {
    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * scale, 0.24 * scale, 0.9 * scale, 10),
      new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.9 })
    );
    trunk.position.y = 0.45 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    const pineMat = new THREE.MeshStandardMaterial({
      color: 0x164e63,
      roughness: 0.85,
    });
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.9,
    });

    const tiers = [
      { y: 1.25, r: 1.22, h: 1.45 },
      { y: 2.15, r: 0.96, h: 1.3 },
      { y: 2.95, r: 0.68, h: 1.1 },
    ];

    tiers.forEach((t) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(t.r * scale, t.h * scale, 14),
        pineMat
      );
      cone.position.y = t.y * scale;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);

      // Snow cap layer on each pine tier
      const snowCone = new THREE.Mesh(
        new THREE.ConeGeometry(t.r * 0.92 * scale, t.h * 0.46 * scale, 14),
        snowMat
      );
      snowCone.position.y = (t.y + t.h * 0.28) * scale;
      tree.add(snowCone);
    });

    if (hasOrnaments) {
      const ornamentColors = [0xfef08a, 0xf472b6, 0x38bdf8, 0xfb923c];
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const tierY = (1.0 + (i % 3) * 0.78) * scale;
        const rad = (0.95 - (i % 3) * 0.24) * scale;
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.07 * scale, 8, 8),
          new THREE.MeshBasicMaterial({ color: ornamentColors[i % ornamentColors.length] })
        );
        bulb.position.set(Math.cos(ang) * rad, tierY, Math.sin(ang) * rad);
        tree.add(bulb);
      }

      // Glowing star topper
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18 * scale, 0),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      star.position.y = 3.62 * scale;
      tree.add(star);
    }

    return tree;
  }

  private buildPineForestAndDecorations(): void {
    const treePlacements = [
      { x: -7.8, z: -5.2, s: 1.25, orn: true },
      { x: 7.8, z: -5.2, s: 1.25, orn: true },
      { x: -10.5, z: -1.6, s: 1.1, orn: false },
      { x: 10.5, z: -1.5, s: 1.15, orn: false },
      { x: -9.4, z: 4.5, s: 1.0, orn: true },
      { x: 9.8, z: 4.8, s: 1.05, orn: true },
      { x: -5.5, z: -8.6, s: 1.35, orn: false },
      { x: 5.5, z: -8.6, s: 1.35, orn: false },
      { x: -2.2, z: -9.8, s: 1.15, orn: false },
      { x: 2.2, z: -9.8, s: 1.2, orn: false },
      { x: -12.2, z: -6.8, s: 1.4, orn: false },
      { x: 12.2, z: -6.8, s: 1.4, orn: false },
    ];

    for (const tp of treePlacements) {
      const tree = this.createSnowPineTree(tp.s, tp.orn);
      tree.position.set(tp.x, 0, tp.z);
      tree.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(tree);
    }

    // Cute Snowman near left pine tree
    const snowman = new THREE.Group();
    snowman.position.set(-6.8, 0, -1.6);
    snowman.rotation.y = 0.55;
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 16), snowMat);
    bot.position.y = 0.42;
    bot.castShadow = true;
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 16), snowMat);
    top.position.y = 1.08;
    top.castShadow = true;
    const carrot = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0xf97316 })
    );
    carrot.rotation.x = Math.PI / 2;
    carrot.position.set(0, 1.08, 0.38);
    snowman.add(bot, top, carrot);
    this.scene.add(snowman);

    // Decorative holiday gift boxes near the marquee platform
    const decoBoxes = [
      { x: -5.8, z: -3.6, s: 0.46, c: 0xf472b6, r: 0xfef08a },
      { x: -5.3, z: -3.2, s: 0.34, c: 0x38bdf8, r: 0xffffff },
      { x: 5.7, z: -3.5, s: 0.48, c: 0xa855f7, r: 0xfef08a },
      { x: 5.2, z: -3.1, s: 0.35, c: 0xfb7185, r: 0xfef3c7 },
    ];
    for (const b of decoBoxes) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(b.s, b.s, b.s),
        new THREE.MeshStandardMaterial({ color: b.c, roughness: 0.6 })
      );
      box.position.set(b.x, b.s / 2, b.z);
      box.rotation.y = b.x;
      box.castShadow = true;
      this.scene.add(box);
    }
  }

  private buildFairyLightGarlands(): void {
    // Warm decorative fairy lights draped gracefully between trees and marquee posts
    const spans: [THREE.Vector3, THREE.Vector3][] = [
      [new THREE.Vector3(-7.8, 3.3, -5.2), new THREE.Vector3(-4.75, 4.6, -4.8)],
      [new THREE.Vector3(4.75, 4.6, -4.8), new THREE.Vector3(7.8, 3.3, -5.2)],
      [new THREE.Vector3(-7.8, 3.1, -5.2), new THREE.Vector3(-9.4, 2.8, 4.5)],
      [new THREE.Vector3(7.8, 3.1, -5.2), new THREE.Vector3(9.8, 2.8, 4.8)],
    ];

    const wireMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const bulbColors = [0xfef08a, 0xfdba74, 0xfbcfe8, 0xbae6fd];
    const bulbGeo = new THREE.SphereGeometry(0.068, 8, 8);

    for (const [start, end] of spans) {
      const mid = start.clone().lerp(end, 0.5);
      mid.y -= 0.72; // Catenary sag
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 20, 0.015, 6, false),
        wireMat
      );
      this.scene.add(wire);

      const bulbCount = 11;
      for (let i = 1; i < bulbCount; i++) {
        const pt = curve.getPoint(i / bulbCount);
        const bulb = new THREE.Mesh(
          bulbGeo,
          new THREE.MeshBasicMaterial({
            color: bulbColors[i % bulbColors.length],
          })
        );
        bulb.position.copy(pt);
        bulb.position.y -= 0.05;
        this.scene.add(bulb);
      }
    }
  }

  private buildSnowfallParticles(): void {
    const count = 1350;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.snowVelocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = Math.random() * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 28;

      this.snowVelocities[i * 3] = (Math.random() - 0.5) * 0.35;
      this.snowVelocities[i * 3 + 1] = -(0.65 + Math.random() * 0.85);
      this.snowVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.35;

      colors[i * 3] = 1;
      colors[i * 3 + 1] = 1;
      colors[i * 3 + 2] = 1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.snowMaterial = new THREE.PointsMaterial({
      size: 0.12,
      vertexColors: true,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    });

    this.snowPoints = new THREE.Points(geo, this.snowMaterial);
    this.scene.add(this.snowPoints);
  }

  private upgradeSnowToMagical2027(): void {
    const colorAttr = this.snowPoints.geometry.getAttribute('color') as THREE.BufferAttribute;
    const arr = colorAttr.array as Float32Array;
    const palette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xfef08a),
      new THREE.Color(0xfbcfe8),
      new THREE.Color(0xbae6fd),
    ];
    for (let i = 0; i < arr.length / 3; i++) {
      const c = palette[i % palette.length];
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    colorAttr.needsUpdate = true;
    this.snowMaterial.size = 0.16;
    this.snowMaterial.opacity = 0.95;
  }

  // ============================================================================
  // PUBLIC STATE SYNC API
  // ============================================================================
  public syncSelfState(state: PlayerState | null): void {
    if (!state) {
      if (this.selfRig) {
        this.scene.remove(this.selfRig.root);
        this.selfRig = null;
      }
      this.selfState = null;
      return;
    }

    if (!this.selfRig || this.selfRig.type !== state.character) {
      if (this.selfRig) {
        this.scene.remove(this.selfRig.root);
      }
      this.selfRig = createPlushCharacterRig(state.character);
      this.selfRig.root.position.set(state.x, 0, state.z);
      this.selfRig.root.rotation.y = state.rotationY;
      this.scene.add(this.selfRig.root);
    }

    this.selfState = { ...state };
  }

  public teleportSelfTo(x: number, z: number, rotY: number): void {
    this.clickTarget = null;
    if (this.selfRig) {
      this.selfRig.root.position.set(x, 0, z);
      this.selfRig.root.rotation.y = rotY;
    }
    if (this.selfState) {
      this.selfState.x = x;
      this.selfState.z = z;
      this.selfState.rotationY = rotY;
      this.selfState.isMoving = false;
    }
    this.callbacks.onSelfTransformChanged(x, z, rotY, false);
  }

  public walkSelfTo(x: number, z: number, targetRotY?: number): void {
    const clamped = this.clampToWorld(x, z);
    this.clickTarget = { x: clamped.x, z: clamped.z, targetRotY };
    this.walkTargetRing.position.set(clamped.x, 0.04, clamped.z);
    this.walkTargetRingAge = 0;
  }

  public syncPartnerState(partner: PlayerState | null): void {
    if (!partner || !partner.isOnline) {
      if (this.partnerRig) {
        this.scene.remove(this.partnerRig.root);
        this.partnerRig = null;
      }
      this.partnerState = partner;
      return;
    }

    if (!this.partnerRig || this.partnerRig.type !== partner.character) {
      if (this.partnerRig) {
        this.scene.remove(this.partnerRig.root);
      }
      this.partnerRig = createPlushCharacterRig(partner.character);
      this.partnerRenderPos.set(partner.x, 0, partner.z);
      this.partnerRenderRotY = partner.rotationY;
      this.partnerRig.root.position.copy(this.partnerRenderPos);
      this.partnerRig.root.rotation.y = partner.rotationY;
      this.scene.add(this.partnerRig.root);
    }

    this.partnerState = { ...partner };
  }

  public setSignText(text: string): void {
    this.marquee.setSignText(text);
  }

  public setNewYear2027State(is2027: boolean): void {
    if (is2027 && !this.isNewYear2027) {
      this.isNewYear2027 = true;
      this.marquee.setYear('2027');
      this.fireworks.setCelebrationActive(true);
      this.upgradeSnowToMagical2027();
    } else if (!is2027 && this.isNewYear2027) {
      // Used only if developer exits Developer Test Preview back to pre-midnight real clock
      this.isNewYear2027 = false;
      this.marquee.setYear('2026');
      this.fireworks.setCelebrationActive(false);
    }
  }

  public triggerLoveSparklesBetweenPlayers(): void {
    if (this.selfRig && this.partnerRig) {
      const mx = (this.selfRig.root.position.x + this.partnerRig.root.position.x) / 2;
      const mz = (this.selfRig.root.position.z + this.partnerRig.root.position.z) / 2;
      this.fireworks.spawnLoveSparkles(mx, 1.35, mz);
    } else if (this.selfRig) {
      this.fireworks.spawnLoveSparkles(
        this.selfRig.root.position.x,
        1.35,
        this.selfRig.root.position.z
      );
    }
  }

  /**
   * Captures the live 3D winter world & composites a high-resolution keepsake Polaroid PNG!
   */
  public capturePolaroidDataUrl(captionTitle: string, coupleNames: string): string {
    this.renderer.render(this.scene, this.camera);
    const glCanvas = this.renderer.domElement;

    const out = document.createElement('canvas');
    const pad = 44;
    const bottomPad = 148;
    const targetW = 1080;
    const aspect = glCanvas.height / Math.max(1, glCanvas.width);
    const photoW = targetW - pad * 2;
    const photoH = Math.round(photoW * Math.min(0.85, Math.max(0.56, aspect)));

    out.width = targetW;
    out.height = photoH + pad + bottomPad;

    const ctx = out.getContext('2d');
    if (!ctx) return glCanvas.toDataURL('image/png');

    // Warm cream Polaroid paper card
    ctx.fillStyle = '#fffdf9';
    ctx.fillRect(0, 0, out.width, out.height);

    // Subtle border
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, out.width - 4, out.height - 4);

    // Draw 3D scene snapshot
    ctx.drawImage(glCanvas, pad, pad, photoW, photoH);

    // Caption & names
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 36px "Mali", "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(captionTitle, out.width / 2, pad + photoH + 60);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 24px "Mali", "Noto Sans Thai", sans-serif';
    const yearBadge = this.isNewYear2027 ? '2027 🎆' : 'New Year’s Eve 2026 → 2027 ♥';
    ctx.fillText(`${coupleNames}  •  ${yearBadge}`, out.width / 2, pad + photoH + 106);

    return out.toDataURL('image/png');
  }

  // ============================================================================
  // INPUT & MOVEMENT LOOP
  // ============================================================================
  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, { passive: true });
  }

  private handleWindowBlur = (): void => {
    this.keysPressed.clear();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private isTypingInInput(): boolean {
    const el = document.activeElement as HTMLElement | null;
    if (!el) return false;
    const tag = el.tagName.toLowerCase();
    if (tag === 'textarea' || el.isContentEditable) return true;
    if (tag === 'input') {
      const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
      return !['range', 'checkbox', 'radio', 'button', 'submit'].includes(type);
    }
    return false;
  }

  /**
   * Maps physical key codes (KeyW/KeyA/KeyS/KeyD, Arrow keys) AND Thai/English characters
   * so WASD walking works seamlessly whether the user's OS keyboard is set to Thai or English!
   */
  private normalizeMovementKey(e: KeyboardEvent): string | null {
    switch (e.code) {
      case 'KeyW':
        return 'w';
      case 'KeyA':
        return 'a';
      case 'KeyS':
        return 's';
      case 'KeyD':
        return 'd';
      case 'KeyQ':
        return 'q';
      case 'KeyE':
        return 'e';
      case 'ArrowUp':
        return 'arrowup';
      case 'ArrowDown':
        return 'arrowdown';
      case 'ArrowLeft':
        return 'arrowleft';
      case 'ArrowRight':
        return 'arrowright';
    }

    const k = e.key.toLowerCase();
    const thaiMap: Record<string, string> = {
      'ไ': 'w',
      '"': 'w',
      'ฟ': 'a',
      'ฤ': 'a',
      'ห': 's',
      'ฆ': 's',
      'ก': 'd',
      'ฏ': 'd',
      'ๆ': 'q',
      'ำ': 'e',
    };
    const mapped = thaiMap[k] ?? k;
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'q', 'e'].includes(mapped)) {
      return mapped;
    }
    return null;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (this.isTypingInInput()) return;
    const mapped = this.normalizeMovementKey(e);
    if (mapped) {
      if (mapped.startsWith('arrow')) {
        e.preventDefault();
      }
      this.keysPressed.add(mapped);
      if (!['q', 'e'].includes(mapped)) {
        this.clickTarget = null;
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const mapped = this.normalizeMovementKey(e);
    if (mapped) {
      this.keysPressed.delete(mapped);
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    this.cameraZoom = THREE.MathUtils.clamp(this.cameraZoom + e.deltaY * 0.0006, 0.72, 1.32);
  };

  private raycastGroundPoint(clientX: number, clientY: number): THREE.Vector3 | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObject(this.groundMesh, false);
    return hits.length > 0 ? hits[0].point : null;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.selfRig || !this.selfState) return;
    if (e.target !== this.renderer.domElement) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    // Blur any previously focused input when clicking onto the 3D game world
    if (this.isTypingInInput()) {
      (document.activeElement as HTMLElement | null)?.blur?.();
    }

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    // 1. Clicking directly on the 3D "Our Little World ♥" wooden sign opens the Edit Sign modal WITHOUT walking!
    if (this.marquee.signHitTargets.length > 0) {
      const signHits = this.raycaster.intersectObjects(this.marquee.signHitTargets, false);
      if (signHits.length > 0) {
        this.callbacks.onSignClicked?.();
        return;
      }
    }

    const pt = this.raycastGroundPoint(e.clientX, e.clientY);
    if (pt) {
      // Check if user tapped directly on the campfire or fishing pond!
      const distFire = Math.hypot(
        pt.x - WORLD_LANDMARKS.campfireCenter.x,
        pt.z - WORLD_LANDMARKS.campfireCenter.z
      );
      if (distFire < 1.3 && this.callbacks.onLandmarkClicked) {
        this.callbacks.onLandmarkClicked('campfire');
        return;
      }

      const distFish = Math.hypot(
        pt.x - WORLD_LANDMARKS.fishingHoleCenter.x,
        pt.z - WORLD_LANDMARKS.fishingHoleCenter.z
      );
      if (distFish < 2.2 && this.callbacks.onLandmarkClicked) {
        this.callbacks.onLandmarkClicked('fishing');
        return;
      }

      this.activeGroundPointerId = e.pointerId;
      // Face outward toward screen (+Z, rotY = 0) when stopping at tapped snow spot!
      this.walkSelfTo(pt.x, pt.z, 0);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.activeGroundPointerId !== e.pointerId) return;
    if (!this.selfRig || !this.selfState) return;
    const pt = this.raycastGroundPoint(e.clientX, e.clientY);
    if (pt) {
      const clamped = this.clampToWorld(pt.x, pt.z);
      this.clickTarget = { x: clamped.x, z: clamped.z, targetRotY: 0 };
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.activeGroundPointerId === e.pointerId) {
      this.activeGroundPointerId = null;
    }
  };

  private clampToWorld(x: number, z: number): { x: number; z: number } {
    let cx = THREE.MathUtils.clamp(x, -8.4, 8.4);
    let cz = THREE.MathUtils.clamp(z, -2.5, 7.8);

    // Keep characters from walking directly into thecampfire flames
    const dfx = cx - WORLD_LANDMARKS.campfireCenter.x;
    const dfz = cz - WORLD_LANDMARKS.campfireCenter.z;
    const df = Math.hypot(dfx, dfz);
    if (df < 1.15 && df > 0.001) {
      cx = WORLD_LANDMARKS.campfireCenter.x + (dfx / df) * 1.15;
      cz = WORLD_LANDMARKS.campfireCenter.z + (dfz / df) * 1.15;
    }

    // Keep characters from walking onto the thin ice fishing hole
    const dlx = cx - WORLD_LANDMARKS.fishingHoleCenter.x;
    const dlz = cz - WORLD_LANDMARKS.fishingHoleCenter.z;
    const dl = Math.hypot(dlx, dlz);
    if (dl < 1.48 && dl > 0.001) {
      cx = WORLD_LANDMARKS.fishingHoleCenter.x + (dlx / dl) * 1.48;
      cz = WORLD_LANDMARKS.fishingHoleCenter.z + (dlz / dl) * 1.48;
    }

    return { x: cx, z: cz };
  }

  private shortestAngleLerp(current: number, target: number, alpha: number): number {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * alpha;
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      this.updateMovement(dt);
      this.updatePartnerInterpolation(dt);
      this.updateEnvironment(elapsed, dt);
      this.updateCamera(dt);

      if (this.selfRig && this.selfState) {
        animatePlushCharacter(this.selfRig, this.selfState, elapsed, this.isNewYear2027);
      }
      if (this.partnerRig && this.partnerState && this.partnerState.isOnline) {
        animatePlushCharacter(this.partnerRig, this.partnerState, elapsed + 0.37, this.isNewYear2027);
      }

      this.renderer.render(this.scene, this.camera);
      this.projectCharacterOverlays();
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private updateMovement(dt: number): void {
    if (!this.selfRig || !this.selfState) return;

    if (this.keysPressed.has('q')) this.cameraAngleOffset -= 1.2 * dt;
    if (this.keysPressed.has('e')) this.cameraAngleOffset += 1.2 * dt;
    this.cameraAngleOffset = THREE.MathUtils.clamp(this.cameraAngleOffset, -0.55, 0.55);

    let moveX = 0;
    let moveZ = 0;

    if (this.keysPressed.has('w') || this.keysPressed.has('arrowup')) moveZ -= 1;
    if (this.keysPressed.has('s') || this.keysPressed.has('arrowdown')) moveZ += 1;
    if (this.keysPressed.has('a') || this.keysPressed.has('arrowleft')) moveX -= 1;
    if (this.keysPressed.has('d') || this.keysPressed.has('arrowright')) moveX += 1;

    const speed = 3.6;
    let isMoving = false;
    let posX = this.selfRig.root.position.x;
    let posZ = this.selfRig.root.position.z;
    let rotY = this.selfRig.root.rotation.y;

    const inputMag = Math.hypot(moveX, moveZ);
    if (inputMag > 0.08) {
      const nx = moveX / Math.max(1, inputMag);
      const nz = moveZ / Math.max(1, inputMag);
      const next = this.clampToWorld(posX + nx * speed * dt, posZ + nz * speed * dt);
      posX = next.x;
      posZ = next.z;
      const desiredRot = Math.atan2(nx, nz);
      rotY = this.shortestAngleLerp(rotY, desiredRot, Math.min(1, dt * 14));
      isMoving = true;
    } else if (this.clickTarget) {
      const dx = this.clickTarget.x - posX;
      const dz = this.clickTarget.z - posZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.08) {
        const step = Math.min(dist, speed * dt);
        const next = this.clampToWorld(posX + (dx / dist) * step, posZ + (dz / dist) * step);
        posX = next.x;
        posZ = next.z;
        const desiredRot = Math.atan2(dx, dz);
        rotY = this.shortestAngleLerp(rotY, desiredRot, Math.min(1, dt * 14));
        isMoving = true;
      } else {
        posX = this.clickTarget.x;
        posZ = this.clickTarget.z;
        if (this.clickTarget.targetRotY !== undefined) {
          rotY = this.clickTarget.targetRotY;
        }
        this.clickTarget = null;
        isMoving = false;
      }
    }

    const changed =
      Math.abs(posX - this.selfState.x) > 0.002 ||
      Math.abs(posZ - this.selfState.z) > 0.002 ||
      Math.abs(rotY - this.selfState.rotationY) > 0.005 ||
      isMoving !== this.selfState.isMoving;

    this.selfRig.root.position.set(posX, 0, posZ);
    this.selfRig.root.rotation.y = rotY;
    this.selfState.x = posX;
    this.selfState.z = posZ;
    this.selfState.rotationY = rotY;
    this.selfState.isMoving = isMoving;

    if (changed) {
      this.callbacks.onSelfTransformChanged(posX, posZ, rotY, isMoving);
    }

    // Update campfire audio & light proximity boost
    const distToFire = Math.hypot(
      posX - WORLD_LANDMARKS.campfireCenter.x,
      posZ - WORLD_LANDMARKS.campfireCenter.z
    );
    const fireWeight = THREE.MathUtils.clamp(1 - (distToFire - 1.5) / 8, 0.15, 1);
    this.callbacks.onCampfireProximity(fireWeight);
  }

  private updatePartnerInterpolation(dt: number): void {
    if (!this.partnerRig || !this.partnerState || !this.partnerState.isOnline) return;

    const alpha = Math.min(1, dt * 12);
    this.partnerRenderPos.x = THREE.MathUtils.lerp(this.partnerRenderPos.x, this.partnerState.x, alpha);
    this.partnerRenderPos.z = THREE.MathUtils.lerp(this.partnerRenderPos.z, this.partnerState.z, alpha);
    this.partnerRenderRotY = this.shortestAngleLerp(
      this.partnerRenderRotY,
      this.partnerState.rotationY,
      alpha
    );

    this.partnerRig.root.position.copy(this.partnerRenderPos);
    this.partnerRig.root.rotation.y = this.partnerRenderRotY;
  }

  private updateEnvironment(elapsed: number, dt: number): void {
    // Gradually brighten environment when New Year 2027 arrives!
    const targetBright = this.isNewYear2027 ? 1 : 0;
    this.envBrightnessLerp = THREE.MathUtils.lerp(this.envBrightnessLerp, targetBright, dt * 0.8);

    this.ambientLight.intensity = 0.65 + this.envBrightnessLerp * 0.48;
    this.hemiLight.intensity = 0.85 + this.envBrightnessLerp * 0.45;
    this.renderer.toneMappingExposure = 1.08 + this.envBrightnessLerp * 0.22;

    // Snowfall drift
    const posAttr = this.snowPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const speedMult = this.isNewYear2027 ? 1.25 : 1.0;

    for (let i = 0; i < arr.length; i += 3) {
      arr[i] += (this.snowVelocities[i] + Math.sin(elapsed * 0.8 + i) * 0.12) * dt;
      arr[i + 1] += this.snowVelocities[i + 1] * speedMult * dt;
      arr[i + 2] += this.snowVelocities[i + 2] * dt;

      if (arr[i + 1] < 0) {
        arr[i] = (Math.random() - 0.5) * 34;
        arr[i + 1] = 15 + Math.random() * 2;
        arr[i + 2] = (Math.random() - 0.5) * 28;
      }
    }
    posAttr.needsUpdate = true;

    // Walk target ring pulse
    if (this.walkTargetRingAge < 1.2) {
      this.walkTargetRingAge += dt;
      const p = this.walkTargetRingAge / 1.2;
      this.walkTargetRing.scale.setScalar(0.75 + p * 0.85);
      (this.walkTargetRing.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.7;
    } else {
      (this.walkTargetRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    // Calculate if characters are sitting around campfire to warm up fire glow
    let fireBoost = 0;
    if (this.selfState && (this.selfState.activity === 'campfire_sit' || this.selfState.activity === 'marshmallow')) {
      fireBoost += 0.5;
    }
    if (this.partnerState?.isOnline && (this.partnerState.activity === 'campfire_sit' || this.partnerState.activity === 'marshmallow')) {
      fireBoost += 0.5;
    }

    this.marquee.update(elapsed, dt);
    this.campfire.update(elapsed, dt, fireBoost);
    this.fishing.update(elapsed, dt);
    this.fireworks.update(dt);
  }

  private updateCamera(dt: number): void {
    // Gently frame the self character while keeping the giant marquee 2026/2027 numbers in view!
    let focusX = 0;
    let focusZ = 1.6;

    if (this.selfRig && this.partnerRig && this.partnerState?.isOnline) {
      // Frame midpoint biased slightly toward self so both characters + 2026/2027 stay beautifully visible
      focusX = THREE.MathUtils.clamp(
        this.selfRig.root.position.x * 0.55 + this.partnerRig.root.position.x * 0.25,
        -4.2,
        4.2
      );
      focusZ = THREE.MathUtils.clamp(
        (this.selfRig.root.position.z + this.partnerRig.root.position.z) * 0.35,
        0.5,
        4.6
      );
    } else if (this.selfRig) {
      focusX = THREE.MathUtils.clamp(this.selfRig.root.position.x * 0.62, -4.4, 4.4);
      focusZ = THREE.MathUtils.clamp(this.selfRig.root.position.z * 0.55, 0.5, 4.6);
    }

    const aspect = this.camera.aspect || 1;
    const targetFov = aspect < 1 ? 54 : aspect < 1.25 ? 48 : 45;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    const portraitScale = aspect < 1 ? Math.min(2.18, 1 / Math.pow(aspect, 0.86)) : aspect < 1.25 ? 1.16 : 1;
    const panDamp = aspect < 1 ? 0.3 : 0.85;
    const framedX = focusX * panDamp;

    const dist = 11.8 * this.cameraZoom * portraitScale;
    const desiredCamX = framedX + Math.sin(this.cameraAngleOffset) * dist;
    const desiredCamZ = focusZ + Math.cos(this.cameraAngleOffset) * dist;
    const desiredCamY = (4.25 * this.cameraZoom + 0.5) * (1 + (portraitScale - 1) * 0.36);

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, desiredCamX, dt * 3.5);
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, desiredCamY, dt * 3.5);
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, desiredCamZ, dt * 3.5);

    const lookY = this.isNewYear2027 ? 2.65 : 2.25;
    this.camera.lookAt(framedX * 0.65, lookY, -1.8);
  }

  private projectCharacterOverlays(): void {
    const overlays: ScreenProjectedPlayer[] = [];
    const width = this.renderer.domElement.clientWidth;
    const height = this.renderer.domElement.clientHeight;
    const now = Date.now();

    const projectOne = (rig: PlushCharacterRig | null, st: PlayerState | null, isSelf: boolean) => {
      if (!rig || !st || (!isSelf && !st.isOnline)) return;
      const worldHead = new THREE.Vector3(
        rig.root.position.x,
        rig.type === 'bunny' ? 2.38 : 2.12,
        rig.root.position.z
      );
      worldHead.project(this.camera);

      const visible = worldHead.z < 1 && worldHead.z > -1;
      const screenX = (worldHead.x * 0.5 + 0.5) * width;
      const screenY = (-worldHead.y * 0.5 + 0.5) * height;

      const activeBubble =
        st.speechBubble && st.speechExpiresAt > now ? st.speechBubble : null;

      overlays.push({
        playerToken: st.playerToken,
        displayName: st.displayName,
        character: st.character,
        screenX,
        screenY,
        visible,
        speechBubble: activeBubble,
        isTyping: Boolean(st.isTyping),
        emote: st.emote,
        activity: st.activity,
        marshmallowStage: st.marshmallowStage,
        fishingPhase: st.fishingPhase,
        isSelf,
      });
    };

    projectOne(this.selfRig, this.selfState, true);
    projectOne(this.partnerRig, this.partnerState, false);

    this.callbacks.onProjectedOverlays(overlays);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}
