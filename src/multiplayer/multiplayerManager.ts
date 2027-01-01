import { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseClient, getSupabaseConfigInfo } from '../supabase/supabaseClient';
import {
  CharacterType,
  ChatMessage,
  ConnectionState,
  FishCatchEvent,
  GiftDeliveryEvent,
  MarshmallowStage,
  PhotoCountdownEvent,
  PlayerState,
  RealtimeBroadcastPayload,
  TransportMode,
} from '../types/game';

const SESSION_PLAYER_TOKEN_KEY = 'olc2027_tab_player_token';
const DEVICE_PLAYER_TOKEN_KEY = 'olc2027_device_player_token';
const SESSION_ACTIVE_ROOM_KEY = 'olc2027_tab_active_session';
const LOCAL_ROOMS_STORAGE_KEY = 'olc2027_local_preview_rooms_v1';

export interface StoredTabSession {
  roomCode: string;
  displayName: string;
  character: CharacterType;
}

interface LocalPreviewRoomData {
  code: string;
  signText: string;
  celebrationTitle?: string;
  celebrationSubtitle?: string;
  players: Record<string, PlayerState>;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface MultiplayerCallbacks {
  onConnectionChange: (state: ConnectionState, mode: TransportMode, error?: string) => void;
  onPartnerUpdate: (partner: PlayerState | null) => void;
  onPartnerConnectionEvent: (event: 'joined' | 'left', partnerName: string) => void;
  onMessagesLoaded: (messages: ChatMessage[]) => void;
  onMessageReceived: (message: ChatMessage) => void;
  onSignUpdated: (signText: string) => void;
  onCelebrationUpdated: (title: string, subtitle: string) => void;
  onGiftReceived: (delivery: GiftDeliveryEvent) => void;
  onFishCaught: (catchEvent: FishCatchEvent) => void;
  onHugRequestFromPartner: (fromToken: string, timestamp: number) => void;
  onHugMatched: (centerX: number, centerZ: number) => void;
  onHoldHandsMatched: (centerX: number, centerZ: number) => void;
  onPhotoCountdown: (event: PhotoCountdownEvent) => void;
  onMarshmallowToast: (fromName: string, stage: MarshmallowStage) => void;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Device-persistent token in Supabase mode (localStorage):
 * - Swiping away a tab / closing Safari or LINE and tapping the link again keeps the SAME token -> instant rejoin, never ROOM_FULL!
 * Per-tab token in Local Preview mode (sessionStorage):
 * - Opening 2 tabs on 1 computer creates 2 distinct players for local testing.
 */
export function getOrCreatePlayerToken(mode: TransportMode = 'supabase'): string {
  if (mode === 'supabase') {
    try {
      let token = localStorage.getItem(DEVICE_PLAYER_TOKEN_KEY);
      if (!token) {
        token = `plr_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
        localStorage.setItem(DEVICE_PLAYER_TOKEN_KEY, token);
      }
      return token;
    } catch {
      // Fall through to sessionStorage if localStorage is restricted
    }
  }

  let token = sessionStorage.getItem(SESSION_PLAYER_TOKEN_KEY);
  if (!token) {
    token = `plr_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
    sessionStorage.setItem(SESSION_PLAYER_TOKEN_KEY, token);
  }
  return token;
}

export function getSavedTabSession(): StoredTabSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_ACTIVE_ROOM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredTabSession;
    if (
      parsed.roomCode &&
      parsed.displayName &&
      (parsed.character === 'bunny' ||
        parsed.character === 'cat' ||
        parsed.character === 'pig')
    ) {
      return parsed;
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export function saveTabSession(session: StoredTabSession): void {
  sessionStorage.setItem(SESSION_ACTIVE_ROOM_KEY, JSON.stringify(session));
}

export function clearTabSession(): void {
  sessionStorage.removeItem(SESSION_ACTIVE_ROOM_KEY);
}

export class MultiplayerManager {
  private callbacks: MultiplayerCallbacks;
  private roomCode: string | null = null;
  private selfPlayer: PlayerState | null = null;
  private partnerPlayer: PlayerState | null = null;
  private transportMode: TransportMode = 'local-preview';

  // Supabase Realtime state
  private supabaseChannel: RealtimeChannel | null = null;
  private dbPersistTimer: number | null = null;
  private reconnectTimer: number | null = null;

  // Local Same-Browser Preview fallback state (strictly labeled, never pretending to be cross-device)
  private localChannel: BroadcastChannel | null = null;
  private localHeartbeatTimer: number | null = null;

  private lastBroadcastMs = 0;
  private partnerWasOnline = false;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
    window.addEventListener('online', this.handleNetworkOnline);
    window.addEventListener('beforeunload', this.handleBeforeUnload);
    window.addEventListener('pagehide', this.handleBeforeUnload);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('pageshow', this.handlePageShow);
  }

  public destroy(): void {
    window.removeEventListener('online', this.handleNetworkOnline);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    window.removeEventListener('pagehide', this.handleBeforeUnload);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pageshow', this.handlePageShow);
    void this.leaveRoom(false);
  }

  private handleVisibilityChange = (): void => {
    if (document.visibilityState === 'visible') {
      void this.resumeAfterScreenWake();
    }
  };

  private handlePageShow = (e: PageTransitionEvent): void => {
    if (e.persisted) {
      void this.resumeAfterScreenWake();
    }
  };

  /**
   * When a user locks/turns off their phone screen and unlocks it later,
   * keep them in the same room and seamlessly restore online status & Realtime channel.
   */
  private async resumeAfterScreenWake(): Promise<void> {
    if (!this.roomCode || !this.selfPlayer) return;

    if (this.transportMode === 'local-preview') {
      this.selfPlayer.isOnline = true;
      this.selfPlayer.lastSeenAt = Date.now();
      this.localChannel?.postMessage({ type: 'presence_ping', player: this.selfPlayer });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    this.callbacks.onConnectionChange('reconnecting', 'supabase');

    // Ensure our player row is back online (or re-inserted cleanly if cleaned up while screen was off >20s)
    const rpcRes = await supabase.rpc('join_or_reconnect_room', {
      p_room_code: this.roomCode,
      p_player_token: this.selfPlayer.playerToken,
      p_display_name: this.selfPlayer.displayName,
      p_character_type: this.selfPlayer.character,
      p_create_if_missing: true,
    });

    if (rpcRes.error) {
      // Fallback direct update if RPC isn't present
      await supabase
        .from('room_players')
        .update({
          display_name: this.selfPlayer.displayName,
          is_online: true,
          last_seen_at: new Date().toISOString(),
        })
        .eq('room_code', this.roomCode)
        .eq('player_token', this.selfPlayer.playerToken);
    }

    await this.reconnectSupabaseChannel();
  }

  private handleNetworkOnline = (): void => {
    if (this.roomCode && this.selfPlayer && this.transportMode === 'supabase') {
      this.callbacks.onConnectionChange('reconnecting', 'supabase');
      void this.reconnectSupabaseChannel();
    }
  };

  private handleBeforeUnload = (): void => {
    if (!this.roomCode || !this.selfPlayer) return;

    if (this.transportMode === 'local-preview') {
      this.markLocalPlayerOffline();
      return;
    }

    // Best-effort keepalive DELETE on tab swipe/close (iOS Safari, Android Chrome, Desktop)
    // Note: if the user only locked their screen and unlocks later, resumeAfterScreenWake() automatically re-joins the same room!
    const config = getSupabaseConfigInfo();
    if (config.isConfigured) {
      const url = `${config.url.replace(/\/$/, '')}/rest/v1/room_players?room_code=eq.${encodeURIComponent(
        this.roomCode
      )}&player_token=eq.${encodeURIComponent(this.selfPlayer.playerToken)}`;
      try {
        void fetch(url, {
          method: 'DELETE',
          keepalive: true,
          headers: {
            apikey: config.anonKey,
            Authorization: `Bearer ${config.anonKey}`,
            Prefer: 'return=minimal',
          },
        });
      } catch {
        // Fallback: partner Presence disconnect + 20s SQL stale cleanup will still free the slot
      }
    }
  };

  public getTransportMode(): TransportMode {
    return getSupabaseConfigInfo().isConfigured ? 'supabase' : 'local-preview';
  }

  public async createOrJoinRoom(params: {
    roomCode: string;
    displayName: string;
    character: CharacterType;
    createIfMissing: boolean;
  }): Promise<{
    roomCode: string;
    signText: string;
    celebrationTitle: string;
    celebrationSubtitle: string;
    initialSelf: PlayerState;
    transportMode: TransportMode;
  }> {
    await this.leaveRoom(false);

    const cleanCode = params.roomCode.trim().toUpperCase();
    const configInfo = getSupabaseConfigInfo();
    this.transportMode = configInfo.isConfigured ? 'supabase' : 'local-preview';
    const playerToken = getOrCreatePlayerToken(this.transportMode);
    this.callbacks.onConnectionChange('connecting', this.transportMode);

    if (this.transportMode === 'supabase') {
      return this.connectViaSupabase({
        roomCode: cleanCode,
        playerToken,
        displayName: params.displayName.trim(),
        character: params.character,
        createIfMissing: params.createIfMissing,
      });
    } else {
      return this.connectViaLocalPreview({
        roomCode: cleanCode,
        playerToken,
        displayName: params.displayName.trim(),
        character: params.character,
        createIfMissing: params.createIfMissing,
      });
    }
  }

  // ============================================================================
  // 1. REAL SUPABASE BACKEND + REALTIME PRESENCE & BROADCAST
  // ============================================================================
  private async connectViaSupabase(params: {
    roomCode: string;
    playerToken: string;
    displayName: string;
    character: CharacterType;
    createIfMissing: boolean;
  }): Promise<{
    roomCode: string;
    signText: string;
    celebrationTitle: string;
    celebrationSubtitle: string;
    initialSelf: PlayerState;
    transportMode: TransportMode;
  }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('SUPABASE_NOT_CONFIGURED');
    }

    let signText = 'Our Little World ♥';
    let celebrationTitle = 'HAPPY NEW YEAR 2027!';
    let celebrationSubtitle = 'อีกหนึ่งปีที่เราได้อยู่ด้วยกัน ♥';
    let spawnX = params.character === 'bunny' ? -1.35 : 1.35;
    let spawnZ = 2.6;

    // Proactively prune any offline or stale (>15s) ghost rows before checking room capacity
    const staleCutoff = new Date(Date.now() - 15000).toISOString();
    await supabase
      .from('room_players')
      .delete()
      .eq('room_code', params.roomCode)
      .neq('player_token', params.playerToken)
      .or(`is_online.eq.false,last_seen_at.lt.${staleCutoff}`);

    // Try atomic RPC first, fallback to standard table queries if RPC wasn't applied separately
    const rpcRes = await supabase.rpc('join_or_reconnect_room', {
      p_room_code: params.roomCode,
      p_player_token: params.playerToken,
      p_display_name: params.displayName,
      p_character_type: params.character,
      p_create_if_missing: params.createIfMissing,
    });

    if (rpcRes.error) {
      const msg = rpcRes.error.message || '';
      if (msg.includes('ROOM_FULL')) {
        this.callbacks.onConnectionChange('error', 'supabase', 'ROOM_FULL');
        throw new Error('ROOM_FULL');
      }
      if (msg.includes('ROOM_NOT_FOUND')) {
        this.callbacks.onConnectionChange('error', 'supabase', 'ROOM_NOT_FOUND');
        throw new Error('ROOM_NOT_FOUND');
      }

      // Fallback to direct table access if RPC does not exist yet
      const roomSelect = await supabase
        .from('rooms')
        .select('*')
        .eq('code', params.roomCode)
        .maybeSingle();

      if (roomSelect.error) {
        this.callbacks.onConnectionChange('error', 'supabase', roomSelect.error.message);
        throw new Error(roomSelect.error.message);
      }

      let roomRow = roomSelect.data;
      if (!roomRow) {
        if (!params.createIfMissing) {
          this.callbacks.onConnectionChange('error', 'supabase', 'ROOM_NOT_FOUND');
          throw new Error('ROOM_NOT_FOUND');
        }
        const inserted = await supabase
          .from('rooms')
          .insert({ code: params.roomCode, sign_text: signText })
          .select('*')
          .single();
        if (inserted.error) {
          throw new Error(inserted.error.message);
        }
        roomRow = inserted.data;
      }

      signText = roomRow.sign_text || signText;
      celebrationTitle = roomRow.celebration_title || celebrationTitle;
      celebrationSubtitle = roomRow.celebration_subtitle || celebrationSubtitle;

      const existingPlayersRes = await supabase
        .from('room_players')
        .select('*')
        .eq('room_code', params.roomCode);

      if (existingPlayersRes.error) {
        throw new Error(existingPlayersRes.error.message);
      }

      const nowMs = Date.now();
      const rawPlayers = existingPlayersRes.data ?? [];
      const staleIds = rawPlayers
        .filter(
          (p) =>
            p.player_token !== params.playerToken &&
            (!p.is_online ||
              nowMs - new Date(p.last_seen_at || 0).getTime() > 20000)
        )
        .map((p) => p.id);

      if (staleIds.length > 0) {
        await supabase.from('room_players').delete().in('id', staleIds);
      }

      const existingPlayers = rawPlayers.filter((p) => !staleIds.includes(p.id));
      const meRow = existingPlayers.find((p) => p.player_token === params.playerToken);

      if (!meRow && existingPlayers.length >= 2) {
        this.callbacks.onConnectionChange('error', 'supabase', 'ROOM_FULL');
        throw new Error('ROOM_FULL');
      }

      if (meRow) {
        spawnX = meRow.pos_x ?? spawnX;
        spawnZ = meRow.pos_z ?? spawnZ;
        await supabase
          .from('room_players')
          .update({
            display_name: params.displayName,
            character_type: params.character,
            is_online: true,
            last_seen_at: new Date().toISOString(),
          })
          .eq('id', meRow.id);
      } else {
        spawnX = existingPlayers.length === 0 ? -1.35 : 1.35;
        const insertPlayer = await supabase.from('room_players').insert({
          room_code: params.roomCode,
          player_token: params.playerToken,
          display_name: params.displayName,
          character_type: params.character,
          pos_x: spawnX,
          pos_z: spawnZ,
          is_online: true,
        });
        if (insertPlayer.error) {
          if (insertPlayer.error.message.includes('ROOM_FULL')) {
            throw new Error('ROOM_FULL');
          }
          throw new Error(insertPlayer.error.message);
        }
      }
    } else if (rpcRes.data) {
      const data = rpcRes.data as {
        room?: {
          sign_text?: string;
          celebration_title?: string;
          celebration_subtitle?: string;
        };
        player?: { pos_x?: number; pos_z?: number };
      };
      signText = data.room?.sign_text || signText;
      celebrationTitle = data.room?.celebration_title || celebrationTitle;
      celebrationSubtitle = data.room?.celebration_subtitle || celebrationSubtitle;
      spawnX = data.player?.pos_x ?? spawnX;
      spawnZ = data.player?.pos_z ?? spawnZ;
    }

    // Load recent message history
    const { data: msgRows } = await supabase
      .from('room_messages')
      .select('*')
      .eq('room_code', params.roomCode)
      .order('created_at', { ascending: true })
      .limit(80);

    if (msgRows) {
      const loadedMessages: ChatMessage[] = msgRows.map((row) => ({
        id: row.id,
        roomCode: row.room_code,
        senderToken: row.sender_token,
        senderName: row.sender_name,
        senderCharacter: row.sender_character as CharacterType,
        content: row.content,
        kind: (row.message_kind as ChatMessage['kind']) || 'chat',
        createdAt: row.created_at,
        metadata: (row.metadata as Record<string, unknown>) || {},
      }));
      this.callbacks.onMessagesLoaded(loadedMessages);
    }

    // Load existing partner state from DB if already registered in room
    const { data: allPlayers } = await supabase
      .from('room_players')
      .select('*')
      .eq('room_code', params.roomCode);

    const partnerRow = (allPlayers ?? []).find(
      (p) =>
        p.player_token !== params.playerToken &&
        Boolean(p.is_online) &&
        Date.now() - new Date(p.last_seen_at || 0).getTime() < 18000
    );
    if (partnerRow) {
      this.partnerPlayer = {
        playerToken: partnerRow.player_token,
        displayName: partnerRow.display_name,
        character: partnerRow.character_type as CharacterType,
        x: partnerRow.pos_x ?? 1.35,
        z: partnerRow.pos_z ?? 2.6,
        rotationY: partnerRow.rotation_y ?? 0,
        isMoving: false,
        emote: (partnerRow.current_emote as PlayerState['emote']) || 'idle',
        emoteExpiresAt: 0,
        activity: (partnerRow.current_activity as PlayerState['activity']) || 'none',
        marshmallowStage: (partnerRow.marshmallow_stage as MarshmallowStage) || 'none',
        marshmallowProgress: 0,
        isRoasting: false,
        fishingPhase: 'idle',
        speechBubble: null,
        speechExpiresAt: 0,
        isOnline: Boolean(partnerRow.is_online),
        lastSeenAt: new Date(partnerRow.last_seen_at || Date.now()).getTime(),
      };
      this.partnerWasOnline = this.partnerPlayer.isOnline;
      this.callbacks.onPartnerUpdate(this.partnerPlayer);
    }

    const initialSelf: PlayerState = {
      playerToken: params.playerToken,
      displayName: params.displayName,
      character: params.character,
      x: spawnX,
      z: spawnZ,
      rotationY: 0,
      isMoving: false,
      emote: 'idle',
      emoteExpiresAt: 0,
      activity: 'none',
      marshmallowStage: 'none',
      marshmallowProgress: 0,
      isRoasting: false,
      fishingPhase: 'idle',
      speechBubble: null,
      speechExpiresAt: 0,
      isOnline: true,
      lastSeenAt: Date.now(),
    };

    this.roomCode = params.roomCode;
    this.selfPlayer = initialSelf;
    saveTabSession({
      roomCode: params.roomCode,
      displayName: params.displayName,
      character: params.character,
    });

    await this.subscribeSupabaseRealtimeChannel();

    // Periodically persist self position/activity to Postgres for seamless refresh recovery
    this.dbPersistTimer = window.setInterval(() => {
      void this.persistSelfStateToSupabase();
    }, 5000);

    return {
      roomCode: params.roomCode,
      signText,
      celebrationTitle,
      celebrationSubtitle,
      initialSelf,
      transportMode: 'supabase',
    };
  }

  private async subscribeSupabaseRealtimeChannel(): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase || !this.roomCode || !this.selfPlayer) return;

    if (this.supabaseChannel) {
      await supabase.removeChannel(this.supabaseChannel);
      this.supabaseChannel = null;
    }

    const roomCode = this.roomCode;
    const myToken = this.selfPlayer.playerToken;

    const channel = supabase.channel(`couple-room:${roomCode}`, {
      config: {
        presence: { key: myToken },
        broadcast: { self: false, ack: false },
      },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<{
          playerToken: string;
          displayName: string;
          character: CharacterType;
        }>();

        const partnerTokens = Object.keys(state).filter((k) => k !== myToken);
        if (partnerTokens.length > 0) {
          const pInfo = state[partnerTokens[0]][0];
          if (pInfo) {
            const wasOnline = this.partnerWasOnline;
            this.partnerWasOnline = true;
            this.partnerPlayer = {
              ...(this.partnerPlayer ?? {
                playerToken: pInfo.playerToken,
                displayName: pInfo.displayName,
                character: pInfo.character,
                x: pInfo.character === 'bunny' ? -1.35 : 1.35,
                z: 2.6,
                rotationY: 0,
                isMoving: false,
                emote: 'idle',
                emoteExpiresAt: 0,
                activity: 'none',
                marshmallowStage: 'none',
                marshmallowProgress: 0,
                isRoasting: false,
                fishingPhase: 'idle',
                speechBubble: null,
                speechExpiresAt: 0,
              }),
              displayName: pInfo.displayName,
              character: pInfo.character,
              isOnline: true,
              lastSeenAt: Date.now(),
            };
            this.callbacks.onPartnerUpdate({ ...this.partnerPlayer });
            if (!wasOnline) {
              this.callbacks.onPartnerConnectionEvent('joined', pInfo.displayName);
              // Immediately send our current state so the newly joined/reconnected partner sees our exact position
              this.broadcastSelfStateImmediate();
            }
          }
        } else if (this.partnerPlayer && this.partnerWasOnline) {
          const leftPartnerToken = this.partnerPlayer.playerToken;
          const leftPartnerName = this.partnerPlayer.displayName;
          this.partnerWasOnline = false;
          // Clear disconnected partner from TopBar & 3D scene immediately so no ghost name remains stuck!
          this.partnerPlayer = null;
          this.callbacks.onPartnerUpdate(null);
          this.callbacks.onPartnerConnectionEvent('left', leftPartnerName);

          // Immediately delete the disconnected partner's row in Postgres so they can rejoin from any tab/device right away
          if (this.roomCode) {
            void supabase
              .from('room_players')
              .delete()
              .eq('room_code', this.roomCode)
              .eq('player_token', leftPartnerToken)
              .then(({ error }) => {
                if (error && this.roomCode) {
                  void supabase
                    .from('room_players')
                    .update({ is_online: false, last_seen_at: new Date().toISOString() })
                    .eq('room_code', this.roomCode)
                    .eq('player_token', leftPartnerToken);
                }
              });
          }
        }
      })
      .on('broadcast', { event: 'sync_event' }, ({ payload }) => {
        this.handleIncomingBroadcast(payload as RealtimeBroadcastPayload);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          this.callbacks.onConnectionChange('connected', 'supabase');
          if (this.selfPlayer) {
            await channel.track({
              playerToken: this.selfPlayer.playerToken,
              displayName: this.selfPlayer.displayName,
              character: this.selfPlayer.character,
              onlineAt: new Date().toISOString(),
            });
            this.broadcastSelfStateImmediate();
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          this.callbacks.onConnectionChange('reconnecting', 'supabase');
          this.scheduleSupabaseReconnect();
        }
      });

    this.supabaseChannel = channel;
  }

  private scheduleSupabaseReconnect(): void {
    if (this.reconnectTimer !== null) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      void this.reconnectSupabaseChannel();
    }, 2500);
  }

  private async reconnectSupabaseChannel(): Promise<void> {
    if (!this.roomCode || !this.selfPlayer || this.transportMode !== 'supabase') return;
    await this.subscribeSupabaseRealtimeChannel();
  }

  private async persistSelfStateToSupabase(): Promise<void> {
    if (this.transportMode !== 'supabase' || !this.roomCode || !this.selfPlayer) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    await supabase
      .from('room_players')
      .update({
        pos_x: this.selfPlayer.x,
        pos_z: this.selfPlayer.z,
        rotation_y: this.selfPlayer.rotationY,
        current_activity: this.selfPlayer.activity,
        current_emote: this.selfPlayer.emote,
        marshmallow_stage: this.selfPlayer.marshmallowStage,
        is_online: true,
        last_seen_at: new Date().toISOString(),
      })
      .eq('room_code', this.roomCode)
      .eq('player_token', this.selfPlayer.playerToken);
  }

  // ============================================================================
  // 2. HONEST SAME-BROWSER TAB PREVIEW TRANSPORT (When Supabase .env is absent)
  // ============================================================================
  private readLocalRoomsMap(): Record<string, LocalPreviewRoomData> {
    try {
      const raw = localStorage.getItem(LOCAL_ROOMS_STORAGE_KEY);
      if (!raw) return {};
      return JSON.parse(raw) as Record<string, LocalPreviewRoomData>;
    } catch {
      return {};
    }
  }

  private writeLocalRoomsMap(map: Record<string, LocalPreviewRoomData>): void {
    try {
      localStorage.setItem(LOCAL_ROOMS_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore quota errors
    }
  }

  private async connectViaLocalPreview(params: {
    roomCode: string;
    playerToken: string;
    displayName: string;
    character: CharacterType;
    createIfMissing: boolean;
  }): Promise<{
    roomCode: string;
    signText: string;
    celebrationTitle: string;
    celebrationSubtitle: string;
    initialSelf: PlayerState;
    transportMode: TransportMode;
  }> {
    const rooms = this.readLocalRoomsMap();
    let room = rooms[params.roomCode];

    if (!room) {
      if (!params.createIfMissing) {
        this.callbacks.onConnectionChange('error', 'local-preview', 'ROOM_NOT_FOUND');
        throw new Error('ROOM_NOT_FOUND');
      }
      room = {
        code: params.roomCode,
        signText: 'Our Little World ♥',
        celebrationTitle: 'HAPPY NEW YEAR 2027!',
        celebrationSubtitle: 'อีกหนึ่งปีที่เราได้อยู่ด้วยกัน ♥',
        players: {},
        messages: [],
        updatedAt: Date.now(),
      };
    }

    const now = Date.now();
    // Prune any offline or stale (> 12s without heartbeat) players so rejoining never gets stuck on ROOM_FULL
    for (const tok of Object.keys(room.players)) {
      if (tok === params.playerToken) continue;
      const p = room.players[tok];
      if (!p || !p.isOnline || now - (p.lastSeenAt ?? 0) > 12000) {
        delete room.players[tok];
      }
    }

    const existingTokens = Object.keys(room.players);
    const isReturning = Boolean(room.players[params.playerToken]);

    if (!isReturning && existingTokens.length >= 2) {
      this.callbacks.onConnectionChange('error', 'local-preview', 'ROOM_FULL');
      throw new Error('ROOM_FULL');
    }

    const existingSelf = room.players[params.playerToken];
    const spawnX = existingSelf
      ? existingSelf.x
      : existingTokens.length === 0
      ? -1.35
      : 1.35;
    const spawnZ = existingSelf ? existingSelf.z : 2.6;

    const initialSelf: PlayerState = {
      playerToken: params.playerToken,
      displayName: params.displayName,
      character: params.character,
      x: spawnX,
      z: spawnZ,
      rotationY: existingSelf?.rotationY ?? 0,
      isMoving: false,
      emote: 'idle',
      emoteExpiresAt: 0,
      activity: 'none',
      marshmallowStage: 'none',
      marshmallowProgress: 0,
      isRoasting: false,
      fishingPhase: 'idle',
      speechBubble: null,
      speechExpiresAt: 0,
      isOnline: true,
      lastSeenAt: now,
    };

    room.players[params.playerToken] = initialSelf;
    room.updatedAt = now;
    rooms[params.roomCode] = room;
    this.writeLocalRoomsMap(rooms);

    this.roomCode = params.roomCode;
    this.selfPlayer = initialSelf;
    saveTabSession({
      roomCode: params.roomCode,
      displayName: params.displayName,
      character: params.character,
    });

    this.callbacks.onMessagesLoaded(room.messages);

    const partnerEntry = Object.values(room.players).find(
      (p) => p.playerToken !== params.playerToken
    );
    if (partnerEntry) {
      const online = now - partnerEntry.lastSeenAt < 6500 && partnerEntry.isOnline;
      this.partnerPlayer = { ...partnerEntry, isOnline: online };
      this.partnerWasOnline = online;
      this.callbacks.onPartnerUpdate({ ...this.partnerPlayer });
    }

    this.localChannel = new BroadcastChannel(`olc2027_room_${params.roomCode}`);
    this.localChannel.onmessage = (ev) => {
      const payload = ev.data as RealtimeBroadcastPayload | { type: 'presence_ping'; player: PlayerState } | { type: 'presence_leave'; token: string };
      if (!payload) return;

      if (payload.type === 'presence_ping') {
        if (payload.player.playerToken === this.selfPlayer?.playerToken) return;
        const wasOnline = this.partnerWasOnline;
        this.partnerWasOnline = true;
        this.partnerPlayer = { ...payload.player, isOnline: true, lastSeenAt: Date.now() };
        this.callbacks.onPartnerUpdate({ ...this.partnerPlayer });
        if (!wasOnline) {
          this.callbacks.onPartnerConnectionEvent('joined', payload.player.displayName);
          this.broadcastSelfStateImmediate();
        }
        return;
      }

      if (payload.type === 'presence_leave') {
        if (this.partnerPlayer && payload.token === this.partnerPlayer.playerToken && this.partnerWasOnline) {
          this.partnerWasOnline = false;
          this.partnerPlayer = { ...this.partnerPlayer, isOnline: false, isMoving: false };
          this.callbacks.onPartnerUpdate({ ...this.partnerPlayer });
          this.callbacks.onPartnerConnectionEvent('left', this.partnerPlayer.displayName);
        }
        return;
      }

      this.handleIncomingBroadcast(payload);
    };

    this.callbacks.onConnectionChange('connected', 'local-preview');

    // Announce join immediately
    this.localChannel.postMessage({ type: 'presence_ping', player: initialSelf });

    this.localHeartbeatTimer = window.setInterval(() => {
      if (!this.selfPlayer || !this.roomCode) return;
      this.selfPlayer.lastSeenAt = Date.now();
      this.localChannel?.postMessage({ type: 'presence_ping', player: this.selfPlayer });

      // Persist snapshot in localStorage & detect partner timeout
      const map = this.readLocalRoomsMap();
      const currentRoom = map[this.roomCode];
      if (currentRoom) {
        currentRoom.players[this.selfPlayer.playerToken] = { ...this.selfPlayer };
        map[this.roomCode] = currentRoom;
        this.writeLocalRoomsMap(map);
      }

      if (this.partnerPlayer && this.partnerWasOnline) {
        if (Date.now() - this.partnerPlayer.lastSeenAt > 6500) {
          this.partnerWasOnline = false;
          this.partnerPlayer = { ...this.partnerPlayer, isOnline: false, isMoving: false };
          this.callbacks.onPartnerUpdate({ ...this.partnerPlayer });
          this.callbacks.onPartnerConnectionEvent('left', this.partnerPlayer.displayName);
        }
      }
    }, 2000);

    return {
      roomCode: params.roomCode,
      signText: room.signText,
      celebrationTitle: room.celebrationTitle || 'HAPPY NEW YEAR 2027!',
      celebrationSubtitle: room.celebrationSubtitle || 'อีกหนึ่งปีที่เราได้อยู่ด้วยกัน ♥',
      initialSelf,
      transportMode: 'local-preview',
    };
  }

  private markLocalPlayerOffline(): void {
    if (!this.roomCode || !this.selfPlayer) return;
    this.localChannel?.postMessage({
      type: 'presence_leave',
      token: this.selfPlayer.playerToken,
    });
    const map = this.readLocalRoomsMap();
    const room = map[this.roomCode];
    if (room && room.players[this.selfPlayer.playerToken]) {
      room.players[this.selfPlayer.playerToken].isOnline = false;
      this.writeLocalRoomsMap(map);
    }
  }

  // ============================================================================
  // 3. UNIFIED SYNCHRONIZED ACTIONS & INCOMING EVENT DISPATCH
  // ============================================================================
  private handleIncomingBroadcast(payload: RealtimeBroadcastPayload): void {
    if (!this.selfPlayer) return;

    switch (payload.type) {
      case 'player_update': {
        if (payload.player.playerToken === this.selfPlayer.playerToken) return;
        const wasOnline = this.partnerWasOnline;
        this.partnerWasOnline = true;
        this.partnerPlayer = {
          ...payload.player,
          // Keep existing active bubble if remote packet didn't overwrite it with expired
          isOnline: true,
          lastSeenAt: Date.now(),
        };
        this.callbacks.onPartnerUpdate({ ...this.partnerPlayer });
        if (!wasOnline) {
          this.callbacks.onPartnerConnectionEvent('joined', payload.player.displayName);
        }
        break;
      }

      case 'speech_bubble': {
        if (payload.senderToken === this.selfPlayer.playerToken) return;
        if (this.partnerPlayer) {
          this.partnerPlayer = {
            ...this.partnerPlayer,
            speechBubble: payload.text,
            speechExpiresAt: Date.now() + 8500,
            isTyping: false,
          };
          this.callbacks.onPartnerUpdate({ ...this.partnerPlayer });
        }
        this.callbacks.onMessageReceived({
          id: payload.messageId,
          roomCode: this.roomCode ?? '',
          senderToken: payload.senderToken,
          senderName: payload.senderName,
          senderCharacter: payload.senderCharacter,
          content: payload.text,
          kind: 'bubble',
          createdAt: payload.createdAt,
        });
        break;
      }

      case 'chat_message': {
        if (payload.message.senderToken === this.selfPlayer.playerToken) return;
        // Show the chat message as a speech bubble above the sender's head on this device too
        if (this.partnerPlayer) {
          this.partnerPlayer = {
            ...this.partnerPlayer,
            speechBubble: payload.message.content.slice(0, 140),
            speechExpiresAt: Date.now() + 8500,
            isTyping: false,
          };
          this.callbacks.onPartnerUpdate({ ...this.partnerPlayer });
        }
        this.callbacks.onMessageReceived(payload.message);
        break;
      }

      case 'sign_update': {
        this.callbacks.onSignUpdated(payload.signText);
        break;
      }

      case 'celebration_update': {
        this.callbacks.onCelebrationUpdated(
          payload.celebrationTitle,
          payload.celebrationSubtitle
        );
        break;
      }

      case 'gift_sent': {
        if (payload.delivery.fromToken === this.selfPlayer.playerToken) return;
        this.callbacks.onGiftReceived(payload.delivery);
        break;
      }

      case 'fish_caught': {
        if (payload.catchEvent.catcherToken === this.selfPlayer.playerToken) return;
        this.callbacks.onFishCaught(payload.catchEvent);
        break;
      }

      case 'hug_request': {
        if (payload.fromToken === this.selfPlayer.playerToken) return;
        this.callbacks.onHugRequestFromPartner(payload.fromToken, payload.timestamp);
        break;
      }

      case 'hug_matched': {
        this.callbacks.onHugMatched(payload.centerX, payload.centerZ);
        break;
      }

      case 'hold_hands_sync': {
        this.callbacks.onHoldHandsMatched(payload.centerX, payload.centerZ);
        break;
      }

      case 'photo_trigger': {
        this.callbacks.onPhotoCountdown(payload.event);
        break;
      }

      case 'marshmallow_toast': {
        if (payload.fromToken === this.selfPlayer.playerToken) return;
        this.callbacks.onMarshmallowToast(payload.fromName, payload.stage);
        break;
      }

      case 'player_left_room': {
        if (payload.playerToken === this.selfPlayer.playerToken) return;
        this.partnerWasOnline = false;
        this.partnerPlayer = null;
        this.callbacks.onPartnerUpdate(null);
        this.callbacks.onPartnerConnectionEvent('left', payload.displayName);
        break;
      }
    }
  }

  private emitPayload(payload: RealtimeBroadcastPayload): void {
    if (this.transportMode === 'supabase' && this.supabaseChannel) {
      void this.supabaseChannel.send({
        type: 'broadcast',
        event: 'sync_event',
        payload,
      });
    } else if (this.transportMode === 'local-preview' && this.localChannel) {
      this.localChannel.postMessage(payload);
    }
  }

  public updateSelfState(nextSelf: PlayerState, forceImmediate = false): void {
    this.selfPlayer = { ...nextSelf, lastSeenAt: Date.now() };
    const now = performance.now();
    // Throttle continuous movement packets to ~20Hz (every 50ms), send state transitions immediately
    if (forceImmediate || now - this.lastBroadcastMs >= 50) {
      this.lastBroadcastMs = now;
      this.emitPayload({
        type: 'player_update',
        player: this.selfPlayer,
      });
    }
  }

  public broadcastSelfStateImmediate(): void {
    if (!this.selfPlayer) return;
    this.lastBroadcastMs = performance.now();
    this.emitPayload({
      type: 'player_update',
      player: this.selfPlayer,
    });
  }

  public async sendSpeechBubble(text: string): Promise<ChatMessage | null> {
    if (!this.selfPlayer || !this.roomCode) return null;
    const trimmed = text.trim().slice(0, 160);
    if (!trimmed) return null;

    const messageId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    this.selfPlayer = {
      ...this.selfPlayer,
      speechBubble: trimmed,
      speechExpiresAt: Date.now() + 8500,
      isTyping: false,
    };
    this.broadcastSelfStateImmediate();

    this.emitPayload({
      type: 'speech_bubble',
      senderToken: this.selfPlayer.playerToken,
      senderName: this.selfPlayer.displayName,
      senderCharacter: this.selfPlayer.character,
      text: trimmed,
      messageId,
      createdAt,
    });

    const chatMsg: ChatMessage = {
      id: messageId,
      roomCode: this.roomCode,
      senderToken: this.selfPlayer.playerToken,
      senderName: this.selfPlayer.displayName,
      senderCharacter: this.selfPlayer.character,
      content: trimmed,
      kind: 'bubble',
      createdAt,
    };

    await this.persistMessage(chatMsg);
    return chatMsg;
  }

  public async sendChatMessage(content: string): Promise<ChatMessage | null> {
    if (!this.selfPlayer || !this.roomCode) return null;
    const trimmed = content.trim().slice(0, 280);
    if (!trimmed) return null;

    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      roomCode: this.roomCode,
      senderToken: this.selfPlayer.playerToken,
      senderName: this.selfPlayer.displayName,
      senderCharacter: this.selfPlayer.character,
      content: trimmed,
      kind: 'chat',
      createdAt: new Date().toISOString(),
    };

    this.emitPayload({
      type: 'chat_message',
      message: msg,
    });

    await this.persistMessage(msg);
    return msg;
  }

  private async persistMessage(msg: ChatMessage): Promise<void> {
    if (!this.roomCode) return;

    if (this.transportMode === 'supabase') {
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase.from('room_messages').insert({
          id: msg.id,
          room_code: msg.roomCode,
          sender_token: msg.senderToken,
          sender_name: msg.senderName,
          sender_character: msg.senderCharacter,
          content: msg.content,
          message_kind: msg.kind,
          metadata: msg.metadata ?? {},
          created_at: msg.createdAt,
        });
      }
    } else {
      const map = this.readLocalRoomsMap();
      const room = map[this.roomCode];
      if (room) {
        room.messages = [...room.messages.slice(-79), msg];
        this.writeLocalRoomsMap(map);
      }
    }
  }

  public async updateDisplayName(newName: string): Promise<string | null> {
    if (!this.roomCode || !this.selfPlayer) return null;
    const cleaned = newName.trim().slice(0, 24);
    if (!cleaned) return null;

    this.selfPlayer = {
      ...this.selfPlayer,
      displayName: cleaned,
      lastSeenAt: Date.now(),
    };

    saveTabSession({
      roomCode: this.roomCode,
      displayName: cleaned,
      character: this.selfPlayer.character,
    });

    // Immediately broadcast updated player state so partner sees the new name right away
    this.broadcastSelfStateImmediate();

    if (this.transportMode === 'supabase') {
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase
          .from('room_players')
          .update({
            display_name: cleaned,
            is_online: true,
            last_seen_at: new Date().toISOString(),
          })
          .eq('room_code', this.roomCode)
          .eq('player_token', this.selfPlayer.playerToken);
      }
      if (this.supabaseChannel) {
        await this.supabaseChannel.track({
          playerToken: this.selfPlayer.playerToken,
          displayName: cleaned,
          character: this.selfPlayer.character,
          onlineAt: new Date().toISOString(),
        });
      }
    } else {
      const map = this.readLocalRoomsMap();
      const room = map[this.roomCode];
      if (room && room.players[this.selfPlayer.playerToken]) {
        room.players[this.selfPlayer.playerToken].displayName = cleaned;
        this.writeLocalRoomsMap(map);
      }
      this.localChannel?.postMessage({ type: 'presence_ping', player: this.selfPlayer });
    }

    return cleaned;
  }

  public async updateWoodenSign(signText: string): Promise<void> {
    if (!this.roomCode || !this.selfPlayer) return;
    const cleaned = signText.trim().slice(0, 42) || 'Our Little World ♥';

    this.emitPayload({
      type: 'sign_update',
      signText: cleaned,
      updatedBy: this.selfPlayer.displayName,
    });

    if (this.transportMode === 'supabase') {
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase
          .from('rooms')
          .update({ sign_text: cleaned, updated_at: new Date().toISOString() })
          .eq('code', this.roomCode);
      }
    } else {
      const map = this.readLocalRoomsMap();
      if (map[this.roomCode]) {
        map[this.roomCode].signText = cleaned;
        this.writeLocalRoomsMap(map);
      }
    }
  }

  public async updateCelebrationMessage(
    title: string,
    subtitle: string
  ): Promise<void> {
    if (!this.roomCode || !this.selfPlayer) return;
    const cleanTitle = title.trim().slice(0, 60) || 'HAPPY NEW YEAR 2027!';
    const cleanSubtitle =
      subtitle.trim().slice(0, 90) || 'อีกหนึ่งปีที่เราได้อยู่ด้วยกัน ♥';

    this.emitPayload({
      type: 'celebration_update',
      celebrationTitle: cleanTitle,
      celebrationSubtitle: cleanSubtitle,
      updatedBy: this.selfPlayer.displayName,
    });

    if (this.transportMode === 'supabase') {
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase
          .from('rooms')
          .update({
            celebration_title: cleanTitle,
            celebration_subtitle: cleanSubtitle,
            updated_at: new Date().toISOString(),
          })
          .eq('code', this.roomCode);
      }
    } else {
      const map = this.readLocalRoomsMap();
      if (map[this.roomCode]) {
        map[this.roomCode].celebrationTitle = cleanTitle;
        map[this.roomCode].celebrationSubtitle = cleanSubtitle;
        this.writeLocalRoomsMap(map);
      }
    }
  }

  public async sendGift(giftId: string, note: string): Promise<GiftDeliveryEvent | null> {
    if (!this.selfPlayer || !this.roomCode) return null;
    const delivery: GiftDeliveryEvent = {
      id: crypto.randomUUID(),
      fromToken: this.selfPlayer.playerToken,
      fromName: this.selfPlayer.displayName,
      fromCharacter: this.selfPlayer.character,
      giftId,
      note: note.trim().slice(0, 140),
      timestamp: Date.now(),
    };

    this.emitPayload({
      type: 'gift_sent',
      delivery,
    });

    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      roomCode: this.roomCode,
      senderToken: this.selfPlayer.playerToken,
      senderName: this.selfPlayer.displayName,
      senderCharacter: this.selfPlayer.character,
      content: `🎁 ${note.trim() || 'Sent a special gift!'}`,
      kind: 'gift',
      createdAt: new Date().toISOString(),
      metadata: { giftId },
    };
    await this.persistMessage(msg);
    return delivery;
  }

  public broadcastFishCatch(catchEvent: FishCatchEvent): void {
    this.emitPayload({
      type: 'fish_caught',
      catchEvent,
    });
  }

  public broadcastHugRequest(): void {
    if (!this.selfPlayer) return;
    this.emitPayload({
      type: 'hug_request',
      fromToken: this.selfPlayer.playerToken,
      timestamp: Date.now(),
    });
  }

  public broadcastHugMatched(centerX: number, centerZ: number): void {
    this.emitPayload({
      type: 'hug_matched',
      centerX,
      centerZ,
      timestamp: Date.now(),
    });
  }

  public broadcastHoldHands(centerX: number, centerZ: number): void {
    this.emitPayload({
      type: 'hold_hands_sync',
      centerX,
      centerZ,
      timestamp: Date.now(),
    });
  }

  public triggerSynchronizedPhoto(): PhotoCountdownEvent | null {
    if (!this.selfPlayer) return null;
    const event: PhotoCountdownEvent = {
      id: crypto.randomUUID(),
      initiatedBy: this.selfPlayer.displayName,
      triggerAt: Date.now() + 3200,
    };
    this.emitPayload({
      type: 'photo_trigger',
      event,
    });
    return event;
  }

  public broadcastMarshmallowToast(stage: MarshmallowStage): void {
    if (!this.selfPlayer) return;
    this.emitPayload({
      type: 'marshmallow_toast',
      fromToken: this.selfPlayer.playerToken,
      fromName: this.selfPlayer.displayName,
      stage,
    });
  }

  public async leaveRoom(clearSavedSession = true): Promise<void> {
    if (this.dbPersistTimer !== null) {
      window.clearInterval(this.dbPersistTimer);
      this.dbPersistTimer = null;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.localHeartbeatTimer !== null) {
      window.clearInterval(this.localHeartbeatTimer);
      this.localHeartbeatTimer = null;
    }

    if (this.transportMode === 'supabase' && this.supabaseChannel) {
      const supabase = getSupabaseClient();
      if (supabase) {
        if (this.roomCode && this.selfPlayer) {
          if (clearSavedSession) {
            // Notify partner immediately that we explicitly left the room
            this.emitPayload({
              type: 'player_left_room',
              playerToken: this.selfPlayer.playerToken,
              displayName: this.selfPlayer.displayName,
            });
            // Explicitly leaving the room: free the player slot immediately
            const delRes = await supabase
              .from('room_players')
              .delete()
              .eq('room_code', this.roomCode)
              .eq('player_token', this.selfPlayer.playerToken);
            if (delRes.error) {
              await supabase
                .from('room_players')
                .update({ is_online: false, last_seen_at: new Date().toISOString() })
                .eq('room_code', this.roomCode)
                .eq('player_token', this.selfPlayer.playerToken);
            }
          } else {
            await supabase
              .from('room_players')
              .update({ is_online: false, last_seen_at: new Date().toISOString() })
              .eq('room_code', this.roomCode)
              .eq('player_token', this.selfPlayer.playerToken);
          }
        }
        await supabase.removeChannel(this.supabaseChannel);
      }
      this.supabaseChannel = null;
    }

    if (this.transportMode === 'local-preview') {
      if (clearSavedSession && this.selfPlayer) {
        this.emitPayload({
          type: 'player_left_room',
          playerToken: this.selfPlayer.playerToken,
          displayName: this.selfPlayer.displayName,
        });
      }
      this.markLocalPlayerOffline();
      if (clearSavedSession && this.roomCode && this.selfPlayer) {
        const map = this.readLocalRoomsMap();
        const room = map[this.roomCode];
        if (room && room.players[this.selfPlayer.playerToken]) {
          delete room.players[this.selfPlayer.playerToken];
          this.writeLocalRoomsMap(map);
        }
      }
      if (this.localChannel) {
        this.localChannel.close();
        this.localChannel = null;
      }
    }

    if (clearSavedSession) {
      clearTabSession();
    }

    this.roomCode = null;
    this.selfPlayer = null;
    this.partnerPlayer = null;
    this.partnerWasOnline = false;
    this.callbacks.onPartnerUpdate(null);
    this.callbacks.onConnectionChange('disconnected', this.getTransportMode());
  }
}
