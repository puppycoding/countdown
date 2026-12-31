import * as THREE from 'three';
import { WORLD_LANDMARKS } from '../activities/activityData';

interface SwimmingFishMesh {
  group: THREE.Group;
  radius: number;
  speed: number;
  angle: number;
  depth: number;
}

export class FishingArea {
  public readonly group = new THREE.Group();
  private fishes: SwimmingFishMesh[] = [];
  private rippleRing: THREE.Mesh;
  private lanternLight: THREE.PointLight;

  constructor() {
    const { x, z } = WORLD_LANDMARKS.fishingHoleCenter;
    this.group.position.set(x, 0, z);

    // Translucent frozen lake surface
    const pondGeo = new THREE.CircleGeometry(2.55, 36);
    const pondMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.16,
      metalness: 0.25,
      transparent: true,
      opacity: 0.78,
    });
    const pondMesh = new THREE.Mesh(pondGeo, pondMat);
    pondMesh.rotation.x = -Math.PI / 2;
    pondMesh.position.y = 0.03;
    pondMesh.receiveShadow = true;
    this.group.add(pondMesh);

    // Deep water bed underneath ice so swimming fish silhouettes are visible!
    const deepWater = new THREE.Mesh(
      new THREE.CircleGeometry(2.5, 32),
      new THREE.MeshBasicMaterial({ color: 0x0c2d48 })
    );
    deepWater.rotation.x = -Math.PI / 2;
    deepWater.position.y = 0.008;
    this.group.add(deepWater);

    // Snowy bank rocks/drifts bordering the frozen pond
    const snowBankMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.92,
    });
    const bankCount = 16;
    for (let i = 0; i < bankCount; i++) {
      const ang = (i / bankCount) * Math.PI * 2;
      // Leave an inviting opening at the upper/back rim (-Z, around 1.5*PI = 4.71 rad) where characters sit facing the camera!
      if (ang > 3.95 && ang < 5.45) continue;
      const drift = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), snowBankMat);
      drift.scale.set(1.3, 0.42, 1.1);
      drift.position.set(Math.cos(ang) * 2.52, 0.08, Math.sin(ang) * 2.52);
      drift.rotation.y = -ang;
      this.group.add(drift);
    }

    // Open circular fishing hole in the center of the frozen lake
    const holeWater = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 28),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x0369a1,
        emissiveIntensity: 0.45,
        roughness: 0.12,
      })
    );
    holeWater.rotation.x = -Math.PI / 2;
    holeWater.position.y = 0.042;
    this.group.add(holeWater);

    const holeRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.69, 0.055, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.4 })
    );
    holeRim.rotation.x = Math.PI / 2;
    holeRim.position.y = 0.05;
    this.group.add(holeRim);

    // Animated water ripple ring inside the fishing hole
    this.rippleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.23, 24),
      new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      })
    );
    this.rippleRing.rotation.x = -Math.PI / 2;
    this.rippleRing.position.y = 0.048;
    this.group.add(this.rippleRing);

    // Swimming fish silhouettes beneath the ice & fishing hole
    const fishColors = [0x38bdf8, 0xf472b6, 0xfacc15, 0x93c5fd];
    for (let i = 0; i < 4; i++) {
      const fishGroup = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        new THREE.MeshBasicMaterial({
          color: fishColors[i % fishColors.length],
          transparent: true,
          opacity: 0.62,
        })
      );
      body.scale.set(1.6, 0.45, 0.75);
      fishGroup.add(body);

      const tail = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.14, 6),
        body.material
      );
      tail.rotation.z = Math.PI / 2;
      tail.position.x = -0.19;
      fishGroup.add(tail);

      this.group.add(fishGroup);
      this.fishes.push({
        group: fishGroup,
        radius: 0.35 + i * 0.42,
        speed: (0.65 + i * 0.18) * (i % 2 === 0 ? 1 : -1),
        angle: i * 1.5,
        depth: 0.022,
      });
    }

    // Cozy wooden lantern post & wooden fish bucket beside the pond
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.75, 10), woodMat);
    post.position.set(-1.65, 0.87, -1.35);
    post.castShadow = true;
    this.group.add(post);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 8), woodMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(-1.42, 1.68, -1.35);
    this.group.add(arm);

    const lanternBulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.24, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    lanternBulb.position.set(-1.18, 1.5, -1.35);
    this.group.add(lanternBulb);

    this.lanternLight = new THREE.PointLight(0xfde047, 1.8, 7.5, 1.6);
    this.lanternLight.position.set(-1.18, 1.45, -1.35);
    this.group.add(this.lanternLight);

    // Two little wooden stools at the upper rim so characters sit facing OUTWARD toward the screen!
    const stoolCoords = [
      { dx: -0.6, dz: -1.22 },
      { dx: 0.6, dz: -1.22 },
    ];
    stoolCoords.forEach((sc) => {
      const stool = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.21, 0.26, 14),
        woodMat
      );
      stool.position.set(sc.dx, 0.13, sc.dz);
      stool.castShadow = true;
      this.group.add(stool);
    });
  }

  public update(elapsedSec: number, dt: number): void {
    // Expanding water ripple inside fishing hole
    const ripplePhase = (elapsedSec * 0.55) % 1;
    const rippleScale = 0.6 + ripplePhase * 2.1;
    this.rippleRing.scale.setScalar(rippleScale);
    (this.rippleRing.material as THREE.MeshBasicMaterial).opacity = (1 - ripplePhase) * 0.55;

    this.lanternLight.intensity = 1.75 + Math.sin(elapsedSec * 3.1) * 0.12;

    // Swim fish smoothly in circles under the ice & hole
    for (const f of this.fishes) {
      f.angle += f.speed * dt;
      const fx = Math.cos(f.angle) * f.radius;
      const fz = Math.sin(f.angle) * f.radius;
      f.group.position.set(fx, f.depth, fz);
      f.group.rotation.y = -f.angle + (f.speed > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
  }
}
