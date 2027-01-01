import * as THREE from 'three';
import { CharacterType, MarshmallowStage } from '../types/game';
import { getMarshmallowHexColor } from '../activities/activityData';

export interface PlushCharacterRig {
  type: CharacterType;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tail: THREE.Group;
  // Props
  marshmallowStickGroup: THREE.Group;
  marshmallowMesh: THREE.Mesh;
  marshmallowMaterial: THREE.MeshStandardMaterial;
  fishingRodGroup: THREE.Group;
  fishingBobber: THREE.Mesh;
  shadowMesh: THREE.Mesh;
}

export function createPlushCharacterRig(type: CharacterType): PlushCharacterRig {
  const root = new THREE.Group();

  // Soft contact shadow disc on the snow
  const shadowGeo = new THREE.CircleGeometry(0.58, 24);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x060e24,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  root.add(shadowMesh);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const isBunny = type === 'bunny';
  const isCat = type === 'cat';
  const isPig = type === 'pig';

  // Plush felt-like matte materials
  const furMat = new THREE.MeshStandardMaterial({
    color: isBunny ? 0xfcfdff : isCat ? 0x1e2029 : 0xfbcfe8,
    roughness: 0.88,
    metalness: 0.02,
  });

  const bellyMat = new THREE.MeshStandardMaterial({
    color: isBunny ? 0xfff1f5 : isCat ? 0x2b2e3b : 0xffe4ef,
    roughness: 0.9,
    metalness: 0.0,
  });

  const innerEarMat = new THREE.MeshStandardMaterial({
    color: isBunny ? 0xf9a8d4 : isCat ? 0xfda4af : 0xf472b6,
    roughness: 0.85,
  });

  const scarfMat = new THREE.MeshStandardMaterial({
    color: isBunny ? 0xf472b6 : isCat ? 0xf59e0b : 0x38bdf8,
    roughness: 0.78,
    metalness: 0.04,
  });

  const blushMat = new THREE.MeshBasicMaterial({
    color: 0xfb7185,
    transparent: true,
    opacity: 0.55,
  });

  // 1. Chubby Plush Torso
  const torsoGeo = new THREE.SphereGeometry(0.46, 26, 22);
  torsoGeo.scale(1, 1.08, 0.92);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.position.y = 0.58;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Soft belly patch
  const bellyGeo = new THREE.SphereGeometry(0.32, 20, 18);
  bellyGeo.scale(0.95, 1.05, 0.45);
  const belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.position.set(0, 0.56, 0.31);
  bodyPivot.add(belly);

  // 2. Cozy Knitted Scarf around neck
  const scarfGroup = new THREE.Group();
  scarfGroup.position.set(0, 0.93, 0);
  const scarfRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.33, 0.095, 14, 28),
    scarfMat
  );
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.castShadow = true;
  scarfGroup.add(scarfRing);

  // Dangling scarf tail
  const scarfTail = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.24, 8, 12),
    scarfMat
  );
  scarfTail.position.set(0.18, -0.17, 0.31);
  scarfTail.rotation.z = 0.22;
  scarfTail.rotation.x = -0.18;
  scarfTail.castShadow = true;
  scarfGroup.add(scarfTail);
  bodyPivot.add(scarfGroup);

  // 3. Cute Oversized Plush Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.28, 0.02);
  bodyPivot.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.46, 28, 24);
  headGeo.scale(1.08, 0.96, 0.98);
  const headMesh = new THREE.Mesh(headGeo, furMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Eyes
  const eyeColor = isCat ? 0xfacc15 : 0x1e1b2e;
  const eyeMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    roughness: 0.2,
    emissive: isCat ? 0xca8a04 : 0x000000,
    emissiveIntensity: isCat ? 0.35 : 0,
  });

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), eyeMat);
  leftEye.scale.set(0.95, 1.15, 0.6);
  leftEye.position.set(-0.175, isPig ? 0.055 : 0.03, 0.415);
  headGroup.add(leftEye);

  const rightEye = leftEye.clone();
  rightEye.position.x = 0.175;
  headGroup.add(rightEye);

  // Cat pupils + sparkly eye catchlights
  const whiteSparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  if (isCat) {
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const leftPupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), pupilMat);
    leftPupil.scale.set(0.65, 1.15, 0.5);
    leftPupil.position.set(-0.175, 0.03, 0.448);
    headGroup.add(leftPupil);

    const rightPupil = leftPupil.clone();
    rightPupil.position.x = 0.175;
    headGroup.add(rightPupil);
  }

  const leftCatchlight = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), whiteSparkleMat);
  leftCatchlight.position.set(-0.155, isPig ? 0.086 : 0.062, 0.462);
  headGroup.add(leftCatchlight);

  const rightCatchlight = leftCatchlight.clone();
  rightCatchlight.position.x = 0.195;
  headGroup.add(rightCatchlight);

  // Rosy blush cheeks
  const leftBlush = new THREE.Mesh(new THREE.CircleGeometry(0.078, 16), blushMat);
  leftBlush.position.set(-0.275, -0.06, 0.405);
  leftBlush.rotation.y = -0.36;
  headGroup.add(leftBlush);

  const rightBlush = new THREE.Mesh(new THREE.CircleGeometry(0.078, 16), blushMat);
  rightBlush.position.set(0.275, -0.06, 0.405);
  rightBlush.rotation.y = 0.36;
  headGroup.add(rightBlush);

  // Cute Nose / Piggy Snout!
  if (isPig) {
    const snoutMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      roughness: 0.55,
    });
    const nostrilMat = new THREE.MeshBasicMaterial({ color: 0x831843 });

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.1, 22), snoutMat);
    snout.rotation.x = Math.PI / 2;
    snout.scale.set(1.22, 1, 0.88);
    snout.position.set(0, -0.045, 0.452);
    snout.castShadow = true;
    headGroup.add(snout);

    const leftNostril = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), nostrilMat);
    leftNostril.scale.set(0.85, 1.25, 0.5);
    leftNostril.position.set(-0.046, -0.045, 0.502);
    headGroup.add(leftNostril);

    const rightNostril = leftNostril.clone();
    rightNostril.position.x = 0.046;
    headGroup.add(rightNostril);
  } else {
    const noseMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      roughness: 0.45,
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), noseMat);
    nose.scale.set(1.2, 0.85, 0.8);
    nose.position.set(0, -0.03, 0.455);
    headGroup.add(nose);
  }

  // Whiskers for Black Cat
  if (isCat) {
    const whiskerMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    for (const side of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        const whisker = new THREE.Mesh(
          new THREE.CylinderGeometry(0.006, 0.004, 0.22, 6),
          whiskerMat
        );
        whisker.rotation.z = (Math.PI / 2) + side * (i * 0.16);
        whisker.rotation.y = -side * 0.28;
        whisker.position.set(side * 0.34, -0.04 + i * 0.032, 0.38);
        headGroup.add(whisker);
      }
    }
  }

  // 4. Ears (Long bunny ears vs Pointed cat ears vs Floppy cute piggy ears)
  const leftEar = new THREE.Group();
  const rightEar = new THREE.Group();

  if (isBunny) {
    leftEar.position.set(-0.18, 0.38, -0.02);
    rightEar.position.set(0.18, 0.38, -0.02);

    const outerEarGeo = new THREE.CapsuleGeometry(0.105, 0.44, 10, 16);
    outerEarGeo.scale(1, 1, 0.58);

    const innerEarGeo = new THREE.CapsuleGeometry(0.062, 0.33, 8, 12);
    innerEarGeo.scale(1, 1, 0.35);

    const lOuter = new THREE.Mesh(outerEarGeo, furMat);
    lOuter.position.y = 0.26;
    lOuter.castShadow = true;
    const lInner = new THREE.Mesh(innerEarGeo, innerEarMat);
    lInner.position.set(0, 0.25, 0.045);
    leftEar.add(lOuter, lInner);
    leftEar.rotation.z = 0.12;

    const rOuter = lOuter.clone();
    const rInner = lInner.clone();
    rightEar.add(rOuter, rInner);
    rightEar.rotation.z = -0.12;
  } else if (isCat) {
    leftEar.position.set(-0.27, 0.33, 0);
    rightEar.position.set(0.27, 0.33, 0);

    const catEarGeo = new THREE.ConeGeometry(0.16, 0.32, 16);
    const catInnerGeo = new THREE.ConeGeometry(0.095, 0.21, 12);

    const lOuter = new THREE.Mesh(catEarGeo, furMat);
    lOuter.position.y = 0.12;
    lOuter.castShadow = true;
    const lInner = new THREE.Mesh(catInnerGeo, innerEarMat);
    lInner.position.set(0, 0.11, 0.048);
    leftEar.add(lOuter, lInner);
    leftEar.rotation.z = 0.34;

    const rOuter = lOuter.clone();
    const rInner = lInner.clone();
    rightEar.add(rOuter, rInner);
    rightEar.rotation.z = -0.34;
  } else {
    // Cute rounded floppy piggy ears tilted slightly forward & outward
    leftEar.position.set(-0.31, 0.3, 0.07);
    rightEar.position.set(0.31, 0.3, 0.07);

    const pigEarGeo = new THREE.ConeGeometry(0.15, 0.26, 16);
    pigEarGeo.scale(1.05, 1, 0.55);
    const pigInnerGeo = new THREE.ConeGeometry(0.09, 0.17, 12);
    pigInnerGeo.scale(1, 1, 0.45);

    const lOuter = new THREE.Mesh(pigEarGeo, innerEarMat);
    lOuter.position.y = 0.09;
    lOuter.castShadow = true;
    const lInner = new THREE.Mesh(
      pigInnerGeo,
      new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.85 })
    );
    lInner.position.set(0, 0.08, 0.036);
    leftEar.add(lOuter, lInner);
    leftEar.rotation.set(0.32, -0.18, 0.52);

    const rOuter = lOuter.clone();
    const rInner = lInner.clone();
    rightEar.add(rOuter, rInner);
    rightEar.rotation.set(0.32, 0.18, -0.52);
  }
  headGroup.add(leftEar, rightEar);

  // 5. Rounded Plush Arms / Paws
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.42, 0.78, 0.05);
  const armGeo = new THREE.CapsuleGeometry(0.11, 0.24, 10, 14);
  const lArmMesh = new THREE.Mesh(armGeo, furMat);
  lArmMesh.position.y = -0.14;
  lArmMesh.castShadow = true;
  leftArm.add(lArmMesh);
  leftArm.rotation.z = 0.38;
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.42, 0.78, 0.05);
  const rArmMesh = lArmMesh.clone();
  rightArm.add(rArmMesh);
  rightArm.rotation.z = -0.38;
  bodyPivot.add(rightArm);

  // 6. Chubby Plush Feet / Legs
  const legGeo = new THREE.CapsuleGeometry(0.13, 0.16, 10, 14);
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.21, 0.22, 0.04);
  const lLegMesh = new THREE.Mesh(legGeo, furMat);
  lLegMesh.position.y = -0.06;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.21, 0.22, 0.04);
  const rLegMesh = lLegMesh.clone();
  rightLeg.add(rLegMesh);
  bodyPivot.add(rightLeg);

  // 7. Tail (Fluffy bunny pom-pom vs Curved cat tail vs Curly piggy tail!)
  const tail = new THREE.Group();
  tail.position.set(0, 0.42, -0.4);
  if (isBunny) {
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), furMat);
    pom.castShadow = true;
    tail.add(pom);
  } else if (isCat) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.16, -0.24),
      new THREE.Vector3(0.08, 0.42, -0.34),
      new THREE.Vector3(0.18, 0.56, -0.22),
    ]);
    const tailTube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.058, 10, false),
      furMat
    );
    tailTube.castShadow = true;
    tail.add(tailTube);
  } else {
    // Adorable curly corkscrew piggy tail!
    const curlPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const ang = u * Math.PI * 2.6;
      curlPts.push(
        new THREE.Vector3(
          Math.sin(ang) * 0.075,
          0.04 + Math.cos(ang) * 0.075 + u * 0.08,
          -u * 0.22
        )
      );
    }
    const curlCurve = new THREE.CatmullRomCurve3(curlPts);
    const pigTail = new THREE.Mesh(
      new THREE.TubeGeometry(curlCurve, 20, 0.036, 8, false),
      innerEarMat
    );
    pigTail.castShadow = true;
    tail.add(pigTail);
  }
  bodyPivot.add(tail);

  // ============================================================================
  // 8. Props: Marshmallow Stick & Ice Fishing Rod attached to Right Paw
  // ============================================================================
  const marshmallowStickGroup = new THREE.Group();
  marshmallowStickGroup.position.set(0, -0.24, 0.06);
  marshmallowStickGroup.visible = false;

  const stickMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.02, 0.95, 8),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 })
  );
  stickMesh.rotation.x = Math.PI / 2;
  stickMesh.position.z = 0.44;
  marshmallowStickGroup.add(stickMesh);

  const marshmallowMaterial = new THREE.MeshStandardMaterial({
    color: 0xfffaf5,
    roughness: 0.65,
    emissive: 0x000000,
    emissiveIntensity: 0.15,
  });
  const marshmallowMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.21, 16),
    marshmallowMaterial
  );
  marshmallowMesh.rotation.x = Math.PI / 2;
  marshmallowMesh.position.z = 0.88;
  marshmallowMesh.castShadow = true;
  marshmallowStickGroup.add(marshmallowMesh);
  rightArm.add(marshmallowStickGroup);

  // Ice Fishing Rod
  const fishingRodGroup = new THREE.Group();
  fishingRodGroup.position.set(0, -0.24, 0.06);
  fishingRodGroup.visible = false;

  const poleMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.028, 1.35, 8),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 })
  );
  poleMesh.rotation.x = Math.PI / 2.5;
  poleMesh.position.set(0, 0.22, 0.56);
  fishingRodGroup.add(poleMesh);

  const lineMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 1.05, 6),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.75 })
  );
  lineMesh.position.set(0, -0.05, 1.15);
  fishingRodGroup.add(lineMesh);

  const fishingBobber = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    })
  );
  fishingBobber.position.set(0, -0.56, 1.15);
  fishingRodGroup.add(fishingBobber);
  rightArm.add(fishingRodGroup);

  return {
    type,
    root,
    bodyPivot,
    headGroup,
    leftEar,
    rightEar,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    tail,
    marshmallowStickGroup,
    marshmallowMesh,
    marshmallowMaterial,
    fishingRodGroup,
    fishingBobber,
    shadowMesh,
  };
}

export function updateRigMarshmallowColor(
  rig: PlushCharacterRig,
  stage: MarshmallowStage
): void {
  const hex = getMarshmallowHexColor(stage);
  rig.marshmallowMaterial.color.set(hex);
  if (stage === 'golden') {
    rig.marshmallowMaterial.emissive.set('#f59e0b');
    rig.marshmallowMaterial.emissiveIntensity = 0.28;
  } else if (stage === 'warming') {
    rig.marshmallowMaterial.emissive.set('#fef08a');
    rig.marshmallowMaterial.emissiveIntensity = 0.12;
  } else {
    rig.marshmallowMaterial.emissive.set('#000000');
    rig.marshmallowMaterial.emissiveIntensity = 0;
  }
}
