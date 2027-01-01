export type Language = 'th' | 'en';

export type CharacterType = 'bunny' | 'cat' | 'pig';

export function getCharacterEmoji(character: CharacterType): string {
  if (character === 'bunny') return '🐰';
  if (character === 'cat') return '🐱';
  return '🐷';
}

export type EmoteType =
  | 'idle'
  | 'wave'
  | 'dance'
  | 'hug_waiting'
  | 'hug_sync'
  | 'sit'
  | 'sleep'
  | 'jump'
  | 'kiss'
  | 'hold_hands'
  | 'photo_pose'
  | 'celebrate'
  | 'eat_marshmallow';

export type ActivityType =
  | 'none'
  | 'campfire_sit'
  | 'marshmallow'
  | 'fishing';

export type MarshmallowStage =
  | 'none'
  | 'raw'
  | 'warming'
  | 'golden'
  | 'toasty'
  | 'burnt';

export type FishingPhase =
  | 'idle'
  | 'casting'
  | 'waiting'
  | 'biting'
  | 'caught';

export interface PlayerState {
  playerToken: string;
  displayName: string;
  character: CharacterType;
  x: number;
  z: number;
  rotationY: number;
  isMoving: boolean;
  emote: EmoteType;
  emoteExpiresAt: number;
  activity: ActivityType;
  marshmallowStage: MarshmallowStage;
  marshmallowProgress: number; // 0..100
  isRoasting: boolean;
  fishingPhase: FishingPhase;
  speechBubble: string | null;
  speechExpiresAt: number;
  isTyping?: boolean;
  isOnline: boolean;
  lastSeenAt: number;
}

export interface ScreenProjectedPlayer {
  playerToken: string;
  displayName: string;
  character: CharacterType;
  screenX: number;
  screenY: number;
  visible: boolean;
  speechBubble: string | null;
  isTyping: boolean;
  emote: EmoteType;
  activity: ActivityType;
  marshmallowStage: MarshmallowStage;
  fishingPhase: FishingPhase;
  isSelf: boolean;
}

export interface ChatMessage {
  id: string;
  roomCode: string;
  senderToken: string;
  senderName: string;
  senderCharacter: CharacterType;
  content: string;
  kind: 'chat' | 'bubble' | 'gift' | 'system';
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export interface FishItem {
  id: string;
  emoji: string;
  rarity: 'common' | 'rare' | 'legendary';
  nameTh: string;
  nameEn: string;
  descTh: string;
  descEn: string;
  color: string;
}

export interface FishCatchEvent {
  id: string;
  catcherToken: string;
  catcherName: string;
  catcherCharacter: CharacterType;
  fish: FishItem;
  timestamp: number;
}

export interface GiftItem {
  id: string;
  emoji: string;
  ribbonColor: string;
  boxColor: string;
  nameTh: string;
  nameEn: string;
  defaultNoteTh: string;
  defaultNoteEn: string;
}

export interface GiftDeliveryEvent {
  id: string;
  fromToken: string;
  fromName: string;
  fromCharacter: CharacterType;
  giftId: string;
  note: string;
  timestamp: number;
}

export interface PhotoCountdownEvent {
  id: string;
  initiatedBy: string;
  triggerAt: number;
}

export type TransportMode = 'supabase' | 'local-preview';

export type ConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export interface RoomSession {
  roomCode: string;
  signText: string;
  transportMode: TransportMode;
  connectionState: ConnectionState;
  errorMessage?: string;
}

export interface CountdownSnapshot {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalRemainingMs: number;
  isNewYear2027: boolean;
  justTransitioned: boolean;
  isDevTestMode: boolean;
}

export interface AudioSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number;   // 0..1
}

export type RealtimeBroadcastPayload =
  | {
      type: 'player_update';
      player: PlayerState;
    }
  | {
      type: 'speech_bubble';
      senderToken: string;
      senderName: string;
      senderCharacter: CharacterType;
      text: string;
      messageId: string;
      createdAt: string;
    }
  | {
      type: 'chat_message';
      message: ChatMessage;
    }
  | {
      type: 'sign_update';
      signText: string;
      updatedBy: string;
    }
  | {
      type: 'celebration_update';
      celebrationTitle: string;
      celebrationSubtitle: string;
      updatedBy: string;
    }
  | {
      type: 'gift_sent';
      delivery: GiftDeliveryEvent;
    }
  | {
      type: 'fish_caught';
      catchEvent: FishCatchEvent;
    }
  | {
      type: 'hug_request';
      fromToken: string;
      timestamp: number;
    }
  | {
      type: 'hug_matched';
      centerX: number;
      centerZ: number;
      timestamp: number;
    }
  | {
      type: 'hold_hands_sync';
      centerX: number;
      centerZ: number;
      timestamp: number;
    }
  | {
      type: 'photo_trigger';
      event: PhotoCountdownEvent;
    }
  | {
      type: 'marshmallow_toast';
      fromToken: string;
      fromName: string;
      stage: MarshmallowStage;
    }
  | {
      type: 'player_left_room';
      playerToken: string;
      displayName: string;
    };
