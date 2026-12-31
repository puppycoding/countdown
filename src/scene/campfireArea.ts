import * as THREE from 'three';
import { WORLD_LANDMARKS } from '../activities/activityData';

interface EmberParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  isSmoke: boolean;
}

export class CampfireArea {
  public readonly group = new THREE.Group();
  public readonly fireLight: THREE.PointLight;
  private outerFlame: THREE.Mesh;
  private midFlame: THREE.Mesh;
  private coreFlame: THREE.Mesh;
  private particles: EmberParticle[] = [];

  constructor() {
    const { x, z } = WORLD_LANDMARKS.campfireCenter;
    this.group.position.set(x, 0, z);

    // Warm melted-snow circle pad under campfire
    const hearthPad = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 24),
      new THREE.MeshStandardMaterial({ color: 0x33261d, roughness: 0.95 })
    );
    hearthPad.rotation.x = -Math.PI / 2;
    hearthPad.position.y = 0.015;
    this.group.add(hearthPad);

    // Stone ring
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.88,
    });
    const stoneCount = 12;
    for (let i = 0; i < stoneCount; i++) {
      const angle = (i / stoneCount) * Math.PI * 2;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), stoneMat);
      stone.scale.set(1.15, 0.72, 1.0);
      stone.position.set(Math.cos(angle) * 0.78, 0.11, Math.sin(angle) * 0.78);
      stone.rotation.y = angle;
      stone.castShadow = true;
      this.group.add(stone);
    }

    // Crossed firewood logs
    const logMat = new THREE.MeshStandardMaterial({
      color: 0x5c3419,
      roughness: 0.9,
    });
    for (let i = 0; i < 4; i++) {
      const log = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.1, 1.15, 10),
        logMat
      );
      log.position.y = 0.16;
      log.rotation.z = Math.PI / 2.35;
      log.rotation.y = (i * Math.PI) / 2 + 0.4;
      log.castShadow = true;
      this.group.add(log);
    }

    // Glowing charcoal bed
    const coalMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    coalMesh.scale.set(1.1, 0.32, 1.1);
    coalMesh.position.y = 0.1;
    this.group.add(coalMesh);

    // Multi-layered animated flames
    this.outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 0.95, 12),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.outerFlame.position.y = 0.54;
    this.group.add(this.outerFlame);

    this.midFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.74, 10),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.92,
      })
    );
    this.midFlame.position.y = 0.48;
    this.group.add(this.midFlame);

    this.coreFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.45, 8),
      new THREE.MeshBasicMaterial({
        color: 0xfef9c3,
      })
    );
    this.coreFlame.position.y = 0.36;
    this.group.add(this.coreFlame);

    // Warm flickering fire light (positioned slightly forward/above to light characters' faces warmly!)
    this.fireLight = new THREE.PointLight(0xff9447, 4.2, 13, 1.45);
    this.fireLight.position.set(0, 1.1, -0.15);
    this.fireLight.castShadow = true;
    this.fireLight.shadow.bias = -0.002;
    this.group.add(this.fireLight);

    // Two cozy log seats behind the campfire so both characters sit facing OUTWARD toward the screen!
    const benchWoodMat = new THREE.MeshStandardMaterial({
      color: 0x6b3e26,
      roughness: 0.85,
    });
    const seatOffsets = [
      { dx: -0.75, dz: -0.95, rotY: -0.24 },
      { dx: 0.75, dz: -0.95, rotY: 0.24 },
    ];
    seatOffsets.forEach((s) => {
      const seatLog = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 1.05, 14),
        benchWoodMat
      );
      seatLog.rotation.z = Math.PI / 2;
      seatLog.rotation.y = s.rotY;
      seatLog.position.set(s.dx, 0.19, s.dz);
      seatLog.castShadow = true;
      seatLog.receiveShadow = true;
      this.group.add(seatLog);
    });

    // Pre-allocate glowing embers & soft smoke particles
    const emberGeo = new THREE.SphereGeometry(0.032, 6, 6);
    const smokeGeo = new THREE.SphereGeometry(0.12, 8, 8);

    for (let i = 0; i < 26; i++) {
      const isSmoke = i >= 18;
      const mat = new THREE.MeshBasicMaterial({
        color: isSmoke ? 0xcbd5e1 : i % 2 === 0 ? 0xfbbf24 : 0xfb923c,
        transparent: true,
        opacity: isSmoke ? 0.18 : 0.9,
      });
      const mesh = new THREE.Mesh(isSmoke ? smokeGeo : emberGeo, mat);
      this.group.add(mesh);
      const p: EmberParticle = {
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: Math.random(),
        maxLife: 1.2 + Math.random() * 1.4,
        isSmoke,
      };
      this.resetParticle(p);
      p.life = Math.random() * p.maxLife;
      this.particles.push(p);
    }
  }

  private resetParticle(p: EmberParticle): void {
    p.life = 0;
    p.maxLife = p.isSmoke ? 2.0 + Math.random() * 1.2 : 1.0 + Math.random() * 1.2;
    p.mesh.position.set(
      (Math.random() - 0.5) * 0.35,
      p.isSmoke ? 0.85 : 0.35,
      (Math.random() - 0.5) * 0.35
    );
    p.vx = (Math.random() - 0.5) * 0.25;
    p.vy = p.isSmoke ? 0.45 + Math.random() * 0.25 : 0.75 + Math.random() * 0.65;
    p.vz = (Math.random() - 0.5) * 0.25;
  }

  public update(elapsedSec: number, dt: number, coupleNearBoost = 0): void {
    // Organic flame flicker
    const s1 = 1 + Math.sin(elapsedSec * 11) * 0.11 + Math.cos(elapsedSec * 7.3) * 0.06;
    const s2 = 1 + Math.cos(elapsedSec * 13.5) * 0.13;
    this.outerFlame.scale.set(1 + Math.sin(elapsedSec * 8) * 0.08, s1, 1 + Math.cos(elapsedSec * 8) * 0.08);
    this.outerFlame.rotation.y = elapsedSec * 1.8;

    this.midFlame.scale.set(1, s2, 1);
    this.midFlame.position.x = Math.sin(elapsedSec * 14) * 0.03;

    this.coreFlame.scale.setScalar(0.92 + Math.sin(elapsedSec * 18) * 0.12);

    // Warm light grows slightly warmer & brighter when characters gather around the fire!
    const baseLight = 3.6 + coupleNearBoost * 1.5;
    this.fireLight.intensity =
      baseLight + Math.sin(elapsedSec * 12.4) * 0.35 + Math.cos(elapsedSec * 19.1) * 0.2;

    for (const p of this.particles) {
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.resetParticle(p);
      }
      const progress = p.life / p.maxLife;
      p.mesh.position.x += (p.vx + Math.sin(elapsedSec * 3 + p.life * 5) * 0.08) * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;

      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      if (p.isSmoke) {
        const sc = 0.7 + progress * 1.6;
        p.mesh.scale.setScalar(sc);
        mat.opacity = (1 - progress) * 0.18;
      } else {
        p.mesh.scale.setScalar(1 - progress * 0.65);
        mat.opacity = 1 - progress;
      }
    }
  }
}
