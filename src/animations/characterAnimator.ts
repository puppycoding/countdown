import { PlushCharacterRig, updateRigMarshmallowColor } from '../characters/plushCharacters';
import { PlayerState } from '../types/game';

/**
 * Procedural 60fps Plush Animation Controller
 * Drives smooth transitions for idle, walk, sit, marshmallow roast, fishing,
 * emotes, synchronized hug, holding hands, and New Year celebration!
 */
export function animatePlushCharacter(
  rig: PlushCharacterRig,
  state: PlayerState,
  elapsedSec: number,
  isCelebrating2027: boolean
): void {
  const isBunny = rig.type === 'bunny';
  const isCat = rig.type === 'cat';
  const t = elapsedSec;

  // Reset baseline transforms
  rig.bodyPivot.position.set(0, 0, 0);
  rig.bodyPivot.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0.38);
  rig.rightArm.rotation.set(0, 0, -0.38);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);
  rig.leftLeg.position.set(-0.21, 0.22, 0.04);
  rig.rightLeg.position.set(0.21, 0.22, 0.04);

  // Subtle adorable idle ear & tail motion
  if (isBunny) {
    rig.leftEar.rotation.z = 0.12 + Math.sin(t * 2.1) * 0.06;
    rig.rightEar.rotation.z = -0.12 - Math.sin(t * 2.1 + 0.7) * 0.06;
    rig.leftEar.rotation.x = Math.sin(t * 1.4) * 0.05;
    rig.rightEar.rotation.x = Math.cos(t * 1.5) * 0.05;
    rig.tail.rotation.y = Math.sin(t * 4) * 0.12;
  } else if (isCat) {
    rig.leftEar.rotation.z = 0.34 + Math.sin(t * 2.6) * 0.04;
    rig.rightEar.rotation.z = -0.34 - Math.sin(t * 2.6 + 0.9) * 0.04;
    rig.tail.rotation.y = Math.sin(t * 2.8) * 0.38;
    rig.tail.rotation.x = Math.cos(t * 1.9) * 0.1;
  } else {
    // Cute piggy floppy ear bounce & curly tail wiggle!
    rig.leftEar.rotation.z = 0.52 + Math.sin(t * 3.0) * 0.07;
    rig.rightEar.rotation.z = -0.52 - Math.sin(t * 3.0 + 0.6) * 0.07;
    rig.tail.rotation.z = Math.sin(t * 5.5) * 0.24;
    rig.tail.rotation.y = Math.cos(t * 4.2) * 0.18;
  }

  // Soft breathing scale/bob
  const breath = Math.sin(t * 2.4) * 0.025;
  rig.bodyPivot.position.y = Math.max(0, breath);
  rig.headGroup.rotation.z = Math.sin(t * 1.3) * 0.035;

  // Toggle props visibility
  const showMarshmallow =
    state.activity === 'marshmallow' && state.marshmallowStage !== 'none';
  rig.marshmallowStickGroup.visible = showMarshmallow;
  if (showMarshmallow) {
    updateRigMarshmallowColor(rig, state.marshmallowStage);
  }

  const showFishing =
    state.activity === 'fishing' && state.fishingPhase !== 'idle';
  rig.fishingRodGroup.visible = showFishing;

  // 1. Walking Waddle Animation
  if (state.isMoving) {
    const walkCycle = t * 11;
    rig.bodyPivot.position.y = Math.abs(Math.sin(walkCycle)) * 0.11;
    rig.bodyPivot.rotation.z = Math.sin(walkCycle) * 0.08;
    rig.leftLeg.rotation.x = Math.sin(walkCycle) * 0.55;
    rig.rightLeg.rotation.x = -Math.sin(walkCycle) * 0.55;
    rig.leftArm.rotation.x = -Math.sin(walkCycle) * 0.45;
    rig.rightArm.rotation.x = Math.sin(walkCycle) * 0.45;
    rig.shadowMesh.scale.setScalar(1 - Math.abs(Math.sin(walkCycle)) * 0.12);
    return;
  }

  rig.shadowMesh.scale.setScalar(1);

  // Determine effective emote (if midnight celebration just fired and player is idle, do happy celebration!)
  const activeEmote =
    state.emote !== 'idle'
      ? state.emote
      : isCelebrating2027 && state.activity === 'none'
      ? 'celebrate'
      : 'idle';

  // 2. Sitting postures (Campfire, Marshmallow, Fishing, or Sit emote)
  const isSitting =
    state.activity === 'campfire_sit' ||
    state.activity === 'marshmallow' ||
    state.activity === 'fishing' ||
    activeEmote === 'sit';

  if (isSitting) {
    rig.bodyPivot.position.y = -0.13;
    rig.leftLeg.rotation.x = -Math.PI / 2.3;
    rig.rightLeg.rotation.x = -Math.PI / 2.3;
    rig.leftLeg.position.set(-0.22, 0.18, 0.24);
    rig.rightLeg.position.set(0.22, 0.18, 0.24);
    rig.headGroup.rotation.x = -0.05 + Math.sin(t * 1.8) * 0.04;
  }

  // 3. Specific Activity Poses
  if (state.activity === 'marshmallow' && state.marshmallowStage !== 'none') {
    if (activeEmote === 'eat_marshmallow') {
      // Bring stick up to cute mouth & nom!
      rig.rightArm.rotation.x = -1.35 + Math.sin(t * 16) * 0.12;
      rig.rightArm.rotation.y = -0.45;
      rig.rightArm.rotation.z = -0.15;
      rig.headGroup.rotation.x = 0.12 + Math.sin(t * 16) * 0.08;
      rig.marshmallowMesh.visible = false;
    } else {
      rig.marshmallowMesh.visible = true;
      // Hold over campfire vs pull back slightly
      const reachAngle = state.isRoasting ? -1.08 : -0.62;
      rig.rightArm.rotation.x = reachAngle + Math.sin(t * 3.2) * 0.04;
      rig.rightArm.rotation.z = -0.12;
    }
    return;
  }

  if (state.activity === 'fishing' && state.fishingPhase !== 'idle') {
    const biteShake =
      state.fishingPhase === 'biting' ? Math.sin(t * 28) * 0.16 : Math.sin(t * 2.2) * 0.03;
    rig.rightArm.rotation.x = -0.88 + biteShake;
    rig.rightArm.rotation.z = -0.14;
    rig.fishingBobber.position.y =
      -0.56 + (state.fishingPhase === 'biting' ? Math.sin(t * 26) * 0.14 : Math.sin(t * 3) * 0.03);
    return;
  }

  // 4. Character Interaction Emotes
  switch (activeEmote) {
    case 'wave': {
      rig.rightArm.rotation.z = -2.35 + Math.sin(t * 11) * 0.35;
      rig.rightArm.rotation.x = -0.2;
      rig.headGroup.rotation.z = -0.14;
      break;
    }
    case 'dance': {
      const beat = t * 8.5;
      rig.bodyPivot.position.y = Math.abs(Math.sin(beat)) * 0.18;
      rig.bodyPivot.rotation.y = Math.sin(beat * 0.5) * 0.45;
      rig.bodyPivot.rotation.z = Math.cos(beat) * 0.12;
      rig.leftArm.rotation.z = 2.1 + Math.sin(beat) * 0.35;
      rig.rightArm.rotation.z = -2.1 + Math.cos(beat) * 0.35;
      break;
    }
    case 'hug_waiting': {
      // Open both arms wide invitingly
      rig.leftArm.rotation.x = -1.15;
      rig.leftArm.rotation.z = 0.55 + Math.sin(t * 4) * 0.08;
      rig.rightArm.rotation.x = -1.15;
      rig.rightArm.rotation.z = -0.55 - Math.sin(t * 4) * 0.08;
      rig.headGroup.rotation.z = 0.1;
      break;
    }
    case 'hug_sync': {
      // Warm tight embrace swaying gently side to side
      rig.bodyPivot.position.y = Math.abs(Math.sin(t * 3.5)) * 0.04;
      rig.bodyPivot.rotation.z = Math.sin(t * 2.6) * 0.08;
      rig.leftArm.rotation.x = -1.35;
      rig.leftArm.rotation.y = 0.42;
      rig.rightArm.rotation.x = -1.35;
      rig.rightArm.rotation.y = -0.42;
      rig.headGroup.rotation.z = 0.18;
      break;
    }
    case 'sleep': {
      rig.bodyPivot.position.y = -0.15;
      rig.leftLeg.rotation.x = -Math.PI / 2.3;
      rig.rightLeg.rotation.x = -Math.PI / 2.3;
      rig.leftLeg.position.set(-0.22, 0.18, 0.24);
      rig.rightLeg.position.set(0.22, 0.18, 0.24);
      rig.headGroup.rotation.x = 0.34 + Math.sin(t * 1.4) * 0.06;
      rig.headGroup.rotation.z = 0.16;
      break;
    }
    case 'jump': {
      const bounce = Math.abs(Math.sin(t * 7.5));
      rig.bodyPivot.position.y = bounce * 0.52;
      rig.leftArm.rotation.z = 2.2;
      rig.rightArm.rotation.z = -2.2;
      rig.shadowMesh.scale.setScalar(1 - bounce * 0.35);
      break;
    }
    case 'kiss': {
      rig.rightArm.rotation.x = -1.45;
      rig.rightArm.rotation.y = -0.3 + Math.sin(t * 5) * 0.2;
      rig.headGroup.rotation.x = -0.12;
      break;
    }
    case 'hold_hands': {
      rig.leftArm.rotation.z = 0.72;
      rig.rightArm.rotation.z = -0.72;
      rig.bodyPivot.rotation.z = Math.sin(t * 2.2) * 0.05;
      rig.headGroup.rotation.z = Math.sin(t * 2.2) * 0.08;
      break;
    }
    case 'photo_pose': {
      // Cute V-sign / happy tilt for the camera!
      rig.rightArm.rotation.z = -2.45;
      rig.headGroup.rotation.z = -0.16;
      rig.bodyPivot.position.y = Math.abs(Math.sin(t * 5)) * 0.06;
      break;
    }
    case 'celebrate': {
      const joy = Math.abs(Math.sin(t * 6.5));
      rig.bodyPivot.position.y = joy * 0.32;
      rig.leftArm.rotation.z = 2.35 + Math.sin(t * 10) * 0.2;
      rig.rightArm.rotation.z = -2.35 - Math.sin(t * 10) * 0.2;
      rig.headGroup.rotation.x = -0.16;
      rig.shadowMesh.scale.setScalar(1 - joy * 0.22);
      break;
    }
    default:
      break;
  }
}
