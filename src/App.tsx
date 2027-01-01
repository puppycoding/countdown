import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { WinterWorldEngine } from './scene/winterWorld';
import {
  AudioSettings,
  CharacterType,
  ChatMessage,
  ConnectionState,
  CountdownSnapshot,
  EmoteType,
  FishCatchEvent,
  GiftDeliveryEvent,
  Language,
  MarshmallowStage,
  PhotoCountdownEvent,
  PlayerState,
  ScreenProjectedPlayer,
  TransportMode,
} from './types/game';
import { countdownEngine } from './countdown/countdownEngine';
import { soundEngine } from './audio/soundEngine';
import {
  generateRoomCode,
  getSavedTabSession,
  MultiplayerManager,
} from './multiplayer/multiplayerManager';
import {
  EMOTE_DEFINITIONS,
  getMarshmallowStageFromProgress,
  rollRandomFish,
  WORLD_LANDMARKS,
} from './activities/activityData';
import { t } from './i18n/translations';
import { LobbyModal } from './components/LobbyModal';
import { TopBar } from './components/TopBar';
import { CountdownHUD } from './components/CountdownHUD';
import { CharacterOverlays } from './components/CharacterOverlays';
import { ActivePanelType, BottomDock } from './components/BottomDock';
import {
  ActivitiesMenuPanel,
  FishCatchShowcaseModal,
  FishingWidget,
  GiftSenderModal,
  GiftUnwrapModal,
  MarshmallowWidget,
  PolaroidResultModal,
  SpeechBubbleModal,
} from './components/ActivityPanels';
import { InteractionMenu } from './components/InteractionMenu';
import { ChatPanel } from './components/ChatPanel';
import { MobileControls } from './components/MobileControls';
import { SettingsModal, SupabaseSetupModal } from './components/SettingsModal';

export const App: React.FC = () => {
  // Default language is Thai ('th'), with optional English ('en')
  const [lang, setLang] = useState<Language>('th');
  const langRef = useRef<Language>('th');
  langRef.current = lang;

  // Detect invitation room code in URL (?room=XXXXXX)
  const [initialInviteCode] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') ?? '').trim().toUpperCase();
  });

  // Room & Multiplayer State
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [signText, setSignText] = useState<string>('Our Little World ♥');
  const signTextRef = useRef(signText);
  signTextRef.current = signText;

  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [transportMode, setTransportMode] = useState<TransportMode>('local-preview');

  const [selfPlayer, setSelfPlayer] = useState<PlayerState | null>(null);
  const selfRef = useRef<PlayerState | null>(null);
  selfRef.current = selfPlayer;

  const [partnerPlayer, setPartnerPlayer] = useState<PlayerState | null>(null);
  const partnerRef = useRef<PlayerState | null>(null);
  partnerRef.current = partnerPlayer;

  // Projected 2D character overlays (nametags & bubbles)
  const [overlays, setOverlays] = useState<ScreenProjectedPlayer[]>([]);

  // Countdown & New Year 2027 State
  const [countdown, setCountdown] = useState<CountdownSnapshot>(() =>
    countdownEngine.getSnapshot()
  );
  const [showCelebrationBanner, setShowCelebrationBanner] = useState<boolean>(() =>
    countdownEngine.getSnapshot().isNewYear2027
  );

  // Audio Settings
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    soundEngine.getSettings()
  );

  // Panels, Modals, Notifications
  const [activePanel, setActivePanel] = useState<ActivePanelType>('none');
  const activePanelRef = useRef<ActivePanelType>('none');
  activePanelRef.current = activePanel;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unreadChat, setUnreadChat] = useState(0);
  const [toastBanner, setToastBanner] = useState<string | null>(null);

  const [pendingGift, setPendingGift] = useState<GiftDeliveryEvent | null>(null);
  const [latestFishCatch, setLatestFishCatch] = useState<FishCatchEvent | null>(null);

  const [photoCountdownSec, setPhotoCountdownSec] = useState<number | null>(null);
  const [cameraFlash, setCameraFlash] = useState(false);
  const [polaroidUrl, setPolaroidUrl] = useState<string | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [showSupabaseSetup, setShowSupabaseSetup] = useState(false);
  const [isEditingSign, setIsEditingSign] = useState(false);
  const [draftSignText, setDraftSignText] = useState('Our Little World ♥');

  const [celebrationTitle, setCelebrationTitle] = useState('HAPPY NEW YEAR 2027!');
  const [celebrationSubtitle, setCelebrationSubtitle] = useState(
    'อีกหนึ่งปีที่เราได้อยู่ด้วยกัน ♥'
  );
  const [isEditingCelebration, setIsEditingCelebration] = useState(false);
  const [draftCelebTitle, setDraftCelebTitle] = useState('HAPPY NEW YEAR 2027!');
  const [draftCelebSubtitle, setDraftCelebSubtitle] = useState(
    'อีกหนึ่งปีที่เราได้อยู่ด้วยกัน ♥'
  );
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftDisplayName, setDraftDisplayName] = useState('');

  // Engine Refs
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<WinterWorldEngine | null>(null);
  const mpRef = useRef<MultiplayerManager | null>(null);
  const fishingTimerRef = useRef<number | null>(null);
  const partnerHugTimestampRef = useRef<number>(0);

  const showToast = useCallback((text: string) => {
    setToastBanner(text);
    window.setTimeout(() => {
      setToastBanner((curr) => (curr === text ? null : curr));
    }, 3600);
  }, []);

  const updateAndSyncSelf = useCallback(
    (updater: (prev: PlayerState) => PlayerState, immediate = true) => {
      setSelfPlayer((prev) => {
        if (!prev) return null;
        const next = updater(prev);
        selfRef.current = next;
        worldRef.current?.syncSelfState(next);
        mpRef.current?.updateSelfState(next, immediate);
        return next;
      });
    },
    []
  );

  // Execute synchronized couple photo sequence
  const runPhotoCountdownSequence = useCallback((triggerAt: number) => {
    updateAndSyncSelf((prev) => ({
      ...prev,
      emote: 'photo_pose',
      emoteExpiresAt: Date.now() + 4500,
    }));

    const tickInterval = window.setInterval(() => {
      const remMs = triggerAt - Date.now();
      if (remMs <= 0) {
        window.clearInterval(tickInterval);
        setPhotoCountdownSec(null);
        setCameraFlash(true);
        soundEngine.playCameraShutter();
        window.setTimeout(() => setCameraFlash(false), 260);

        const me = selfRef.current;
        const partner = partnerRef.current;
        const names =
          me && partner?.isOnline
            ? `${me.displayName} ♥ ${partner.displayName}`
            : me?.displayName ?? 'Our Little World';

        const url = worldRef.current?.capturePolaroidDataUrl(
          signTextRef.current,
          names
        );
        if (url) {
          setPolaroidUrl(url);
        }
      } else {
        setPhotoCountdownSec(Math.ceil(remMs / 1000));
      }
    }, 120);
  }, [updateAndSyncSelf]);

  // 1. Mount 3D Winter Wonderland Engine
  useEffect(() => {
    if (!canvasContainerRef.current) return;

    const engine = new WinterWorldEngine(canvasContainerRef.current, {
      onSelfTransformChanged: (x, z, rotY, isMoving) => {
        setSelfPlayer((prev) => {
          if (!prev) return null;

          const nearCampfireSeat =
            Math.hypot(
              x - WORLD_LANDMARKS.campfireCenter.x,
              z - WORLD_LANDMARKS.campfireCenter.z
            ) < 2.15;
          const nearFishingSeat =
            Math.hypot(
              x - WORLD_LANDMARKS.fishingHoleCenter.x,
              z - WORLD_LANDMARKS.fishingHoleCenter.z
            ) < 2.35;

          // Strictly clear ANY seated activity (campfire, marshmallow, or fishing) the moment player moves or leaves the seat!
          const shouldClearActivity =
            prev.activity !== 'none' &&
            (isMoving ||
              ((prev.activity === 'campfire_sit' || prev.activity === 'marshmallow') &&
                !nearCampfireSeat) ||
              (prev.activity === 'fishing' && !nearFishingSeat));

          if (shouldClearActivity && fishingTimerRef.current) {
            window.clearTimeout(fishingTimerRef.current);
            fishingTimerRef.current = null;
          }

          const shouldClearStaticEmote =
            isMoving &&
            (prev.emote === 'sit' ||
              prev.emote === 'sleep' ||
              prev.emote === 'hug_sync' ||
              prev.emote === 'hold_hands');

          const next: PlayerState = {
            ...prev,
            x,
            z,
            rotationY: rotY,
            isMoving,
            activity: shouldClearActivity ? 'none' : prev.activity,
            marshmallowStage: shouldClearActivity ? 'none' : prev.marshmallowStage,
            marshmallowProgress: shouldClearActivity ? 0 : prev.marshmallowProgress,
            isRoasting: shouldClearActivity ? false : prev.isRoasting,
            fishingPhase: shouldClearActivity ? 'idle' : prev.fishingPhase,
            emote: shouldClearStaticEmote ? 'idle' : prev.emote,
          };
          selfRef.current = next;
          if (shouldClearActivity || shouldClearStaticEmote) {
            worldRef.current?.syncSelfState(next);
          }
          mpRef.current?.updateSelfState(next, shouldClearActivity);
          return next;
        });
      },
      onProjectedOverlays: (nextOverlays) => {
        setOverlays(nextOverlays);
      },
      onCampfireProximity: (weight01) => {
        soundEngine.setCampfireProximity(weight01);
      },
      onFireworkSound: () => {
        soundEngine.playFireworkBurst();
      },
      onLandmarkClicked: (landmark) => {
        if (landmark === 'campfire') {
          handleSitByCampfire();
        } else if (landmark === 'fishing') {
          handleStartFishing();
        }
      },
      onSignClicked: () => {
        if (!selfRef.current) return;
        setDraftSignText(signTextRef.current);
        setIsEditingSign(true);
      },
    });

    worldRef.current = engine;
    const initSnap = countdownEngine.getSnapshot();
    engine.setNewYear2027State(initSnap.isNewYear2027);

    return () => {
      engine.dispose();
      worldRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Initialize Multiplayer Manager & Auto-Reconnect Saved Tab Session
  useEffect(() => {
    const mp = new MultiplayerManager({
      onConnectionChange: (state, mode) => {
        setConnectionState(state);
        setTransportMode(mode);
      },
      onPartnerUpdate: (partner) => {
        partnerRef.current = partner;
        setPartnerPlayer(partner);
        worldRef.current?.syncPartnerState(partner);
      },
      onPartnerConnectionEvent: (ev, partnerName) => {
        if (ev === 'joined') {
          soundEngine.playGiftChime();
          showToast(
            langRef.current === 'th'
              ? `♥ ${partnerName} เข้ามาในห้องแล้ว! ♥`
              : `♥ ${partnerName} joined the room! ♥`
          );
        } else {
          showToast(
            langRef.current === 'th'
              ? `${partnerName} ออฟไลน์ชั่วคราว`
              : `${partnerName} disconnected temporarily`
          );
        }
      },
      onMessagesLoaded: (loaded) => {
        setMessages(loaded);
      },
      onMessageReceived: (msg) => {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        if (activePanelRef.current !== 'chat') {
          setUnreadChat((c) => c + 1);
        }
      },
      onSignUpdated: (nextSign) => {
        setSignText(nextSign);
        worldRef.current?.setSignText(nextSign);
      },
      onCelebrationUpdated: (nextTitle, nextSubtitle) => {
        setCelebrationTitle(nextTitle);
        setCelebrationSubtitle(nextSubtitle);
      },
      onGiftReceived: (delivery) => {
        soundEngine.playGiftChime();
        worldRef.current?.triggerLoveSparklesBetweenPlayers();
        setPendingGift(delivery);
      },
      onFishCaught: (catchEvent) => {
        soundEngine.playGiftChime();
        setLatestFishCatch(catchEvent);
      },
      onHugRequestFromPartner: (_fromToken, ts) => {
        partnerHugTimestampRef.current = ts;
        const pName = partnerRef.current?.displayName ?? 'Partner';
        showToast(
          langRef.current === 'th'
            ? `🤗 ${pName} กำลังอ้าแขนรอกอดคุณอยู่!`
            : `🤗 ${pName} wants a hug! Press Hug to embrace!`
        );
      },
      onHugMatched: (centerX, centerZ) => {
        const me = selfRef.current;
        if (!me) return;
        const partner = partnerRef.current;
        const isLeft = partner
          ? me.playerToken < partner.playerToken
          : me.character !== 'cat';
        const myX = centerX + (isLeft ? -0.38 : 0.38);
        // Three-quarter outward angle so both cute plush faces are clearly visible while hugging!
        const myRot = isLeft ? 0.62 : -0.62;

        worldRef.current?.teleportSelfTo(myX, centerZ, myRot);
        worldRef.current?.triggerLoveSparklesBetweenPlayers();
        soundEngine.playGiftChime();

        const bubble =
          langRef.current === 'th' ? 'กอดกันอุ่นที่สุดเลย ♥' : 'Warmest hug ever ♥';
        updateAndSyncSelf((prev) => ({
          ...prev,
          x: myX,
          z: centerZ,
          rotationY: myRot,
          activity: 'none',
          emote: 'hug_sync',
          emoteExpiresAt: Date.now() + 7000,
          speechBubble: bubble,
          speechExpiresAt: Date.now() + 6500,
        }));
      },
      onHoldHandsMatched: (centerX, centerZ) => {
        const me = selfRef.current;
        if (!me) return;
        const partner = partnerRef.current;
        const isLeft = partner
          ? me.playerToken < partner.playerToken
          : me.character !== 'cat';
        const myX = centerX + (isLeft ? -0.48 : 0.48);
        // Face forward toward camera together while holding hands in front of 2026/2027!
        const myRot = 0;

        worldRef.current?.teleportSelfTo(myX, centerZ, myRot);
        worldRef.current?.triggerLoveSparklesBetweenPlayers();

        updateAndSyncSelf((prev) => ({
          ...prev,
          x: myX,
          z: centerZ,
          rotationY: myRot,
          activity: 'none',
          emote: 'hold_hands',
          emoteExpiresAt: Date.now() + 10000,
        }));
      },
      onPhotoCountdown: (ev: PhotoCountdownEvent) => {
        runPhotoCountdownSequence(ev.triggerAt);
      },
      onMarshmallowToast: (fromName, stage) => {
        if (stage === 'golden') {
          worldRef.current?.triggerLoveSparklesBetweenPlayers();
          showToast(
            langRef.current === 'th'
              ? `🍡 ${fromName} ปิ้งมาร์ชเมลโลว์สีทองเพอร์เฟกต์!`
              : `🍡 ${fromName} roasted a Golden Perfect marshmallow!`
          );
        }
      },
    });

    mpRef.current = mp;
    setTransportMode(mp.getTransportMode());

    // Automatic session reconnect on browser refresh!
    const saved = getSavedTabSession();
    if (
      saved &&
      (!initialInviteCode || initialInviteCode === saved.roomCode)
    ) {
      void mp
        .createOrJoinRoom({
          roomCode: saved.roomCode,
          displayName: saved.displayName,
          character: saved.character,
          createIfMissing: true,
        })
        .then((res) => {
          setRoomCode(res.roomCode);
          setSignText(res.signText);
          setCelebrationTitle(res.celebrationTitle);
          setCelebrationSubtitle(res.celebrationSubtitle);
          setSelfPlayer(res.initialSelf);
          selfRef.current = res.initialSelf;
          worldRef.current?.setSignText(res.signText);
          worldRef.current?.syncSelfState(res.initialSelf);
        })
        .catch(() => {
          // If room no longer exists, stay cleanly in lobby
        });
    }

    return () => {
      mp.destroy();
      mpRef.current = null;
    };
  }, [initialInviteCode, runPhotoCountdownSequence, showToast, updateAndSyncSelf]);

  // 3. Real-time Countdown & Automatic Midnight 2027 Celebration Loop
  useEffect(() => {
    void countdownEngine.syncClockWithNetwork();

    const timer = window.setInterval(() => {
      const snap = countdownEngine.getSnapshot();
      setCountdown(snap);
      worldRef.current?.setNewYear2027State(snap.isNewYear2027);

      if (snap.justTransitioned) {
        setShowCelebrationBanner(true);
        soundEngine.playNewYearCelebrationFanfare();

        // Celebratory screen confetti burst alongside 3D sky fireworks!
        confetti({
          particleCount: 110,
          spread: 85,
          origin: { y: 0.55 },
          colors: ['#fde047', '#f472b6', '#38bdf8', '#c084fc', '#ffffff'],
        });

        if (selfRef.current) {
          const msg =
            langRef.current === 'th'
              ? 'สวัสดีปีใหม่ 2027 นะ! อยู่ด้วยกันไปนานๆ เลย ♥🎆'
              : 'HAPPY NEW YEAR 2027! ♥🎆';
          updateAndSyncSelf((prev) => ({
            ...prev,
            emote: 'celebrate',
            emoteExpiresAt: Date.now() + 14000,
            speechBubble: msg,
            speechExpiresAt: Date.now() + 10000,
          }));
        }
      }

      // Expire temporary emotes & speech bubbles cleanly
      const me = selfRef.current;
      if (me) {
        const now = Date.now();
        const emoteExpired =
          me.emote !== 'idle' &&
          me.emote !== 'sit' &&
          me.emote !== 'sleep' &&
          me.emoteExpiresAt > 0 &&
          now > me.emoteExpiresAt;
        const bubbleExpired =
          me.speechBubble !== null && me.speechExpiresAt > 0 && now > me.speechExpiresAt;

        if (emoteExpired || bubbleExpired) {
          updateAndSyncSelf(
            (prev) => ({
              ...prev,
              emote: emoteExpired ? 'idle' : prev.emote,
              speechBubble: bubbleExpired ? null : prev.speechBubble,
            }),
            true
          );
        }
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [updateAndSyncSelf]);

  // 4. Marshmallow Cooking Simulation Loop (when holding stick over campfire)
  useEffect(() => {
    if (
      !selfPlayer ||
      selfPlayer.activity !== 'marshmallow' ||
      !selfPlayer.isRoasting ||
      selfPlayer.marshmallowStage === 'none'
    ) {
      return;
    }

    const cookInterval = window.setInterval(() => {
      setSelfPlayer((prev) => {
        if (!prev || prev.activity !== 'marshmallow' || !prev.isRoasting) return prev;
        const nextProgress = Math.min(100, prev.marshmallowProgress + 2.3);
        const nextStage = getMarshmallowStageFromProgress(nextProgress);
        const stageChanged = nextStage !== prev.marshmallowStage;

        if (stageChanged && nextStage === 'golden') {
          soundEngine.playMarshmallowChime(false);
        }

        const next: PlayerState = {
          ...prev,
          marshmallowProgress: nextProgress,
          marshmallowStage: nextStage,
        };
        selfRef.current = next;
        worldRef.current?.syncSelfState(next);
        mpRef.current?.updateSelfState(next, stageChanged);
        return next;
      });
    }, 160);

    return () => window.clearInterval(cookInterval);
  }, [selfPlayer?.activity, selfPlayer?.isRoasting, selfPlayer?.marshmallowStage]);

  // ============================================================================
  // USER INTERACTION HANDLERS
  // ============================================================================
  const unlockAudioOnAction = () => {
    soundEngine.unlockFromUserGesture();
    setAudioSettings(soundEngine.getSettings());
  };

  const handleJoinOrCreate = async (params: {
    mode: 'create' | 'join';
    roomCode: string;
    displayName: string;
    character: CharacterType;
  }) => {
    unlockAudioOnAction();
    if (!mpRef.current) return;

    const targetCode =
      params.mode === 'create' ? generateRoomCode() : params.roomCode;

    const res = await mpRef.current.createOrJoinRoom({
      roomCode: targetCode,
      displayName: params.displayName,
      character: params.character,
      createIfMissing: params.mode === 'create',
    });

    setRoomCode(res.roomCode);
    setSignText(res.signText);
    setCelebrationTitle(res.celebrationTitle);
    setCelebrationSubtitle(res.celebrationSubtitle);
    setSelfPlayer(res.initialSelf);
    selfRef.current = res.initialSelf;

    worldRef.current?.setSignText(res.signText);
    worldRef.current?.syncSelfState(res.initialSelf);
    soundEngine.playCharacterBoop(params.character);

    // Update browser URL query param so sharing URL directly invites partner
    const url = new URL(window.location.href);
    url.searchParams.set('room', res.roomCode);
    window.history.replaceState({}, '', url.toString());
  };

  const chooseCampfireSeat = (me: PlayerState) => {
    const seats = WORLD_LANDMARKS.campfireSeats;
    const partner = partnerRef.current;
    if (partner?.isOnline) {
      const d0 = Math.hypot(partner.x - seats[0].x, partner.z - seats[0].z);
      const d1 = Math.hypot(partner.x - seats[1].x, partner.z - seats[1].z);
      if (d0 < 0.6) return seats[1];
      if (d1 < 0.6) return seats[0];
    }
    return me.character === 'cat' ? seats[1] : seats[0];
  };

  const chooseFishingSeat = (me: PlayerState) => {
    const seats = WORLD_LANDMARKS.fishingSeats;
    const partner = partnerRef.current;
    if (partner?.isOnline) {
      const d0 = Math.hypot(partner.x - seats[0].x, partner.z - seats[0].z);
      const d1 = Math.hypot(partner.x - seats[1].x, partner.z - seats[1].z);
      if (d0 < 0.6) return seats[1];
      if (d1 < 0.6) return seats[0];
    }
    return me.character === 'cat' ? seats[1] : seats[0];
  };

  const handleSitByCampfire = () => {
    unlockAudioOnAction();
    const me = selfRef.current;
    if (!me) return;
    const seat = chooseCampfireSeat(me);
    worldRef.current?.teleportSelfTo(seat.x, seat.z, seat.rotY);
    soundEngine.playCharacterBoop(me.character);

    updateAndSyncSelf((prev) => ({
      ...prev,
      x: seat.x,
      z: seat.z,
      rotationY: seat.rotY,
      isMoving: false,
      activity: 'campfire_sit',
      marshmallowStage: 'none',
      isRoasting: false,
      fishingPhase: 'idle',
      emote: 'idle',
    }));
  };

  const handleStartMarshmallow = () => {
    unlockAudioOnAction();
    const me = selfRef.current;
    if (!me) return;
    const seat = chooseCampfireSeat(me);
    worldRef.current?.teleportSelfTo(seat.x, seat.z, seat.rotY);
    soundEngine.playMarshmallowChime(false);

    updateAndSyncSelf((prev) => ({
      ...prev,
      x: seat.x,
      z: seat.z,
      rotationY: seat.rotY,
      isMoving: false,
      activity: 'marshmallow',
      marshmallowStage: 'raw',
      marshmallowProgress: 4,
      isRoasting: false,
      fishingPhase: 'idle',
      emote: 'idle',
    }));
  };

  const handleEatMarshmallow = () => {
    const me = selfRef.current;
    if (!me) return;
    const stage: MarshmallowStage = me.marshmallowStage;
    soundEngine.playMarshmallowChime(true);
    mpRef.current?.broadcastMarshmallowToast(stage);

    if (stage === 'golden') {
      worldRef.current?.triggerLoveSparklesBetweenPlayers();
    }

    const reactionTh =
      stage === 'golden'
        ? 'งั่ม! สีทองกรอบนอกนุ่มใน อร่อยละลายเลย~ 🌟😋'
        : stage === 'burnt'
        ? 'แง ไหม้เกรียมเลย แต่กินด้วยกันก็อร่อยนะ 😆'
        : 'งั่มๆ หอมหวานอุ่นๆ 😋♥';

    const reactionEn =
      stage === 'golden'
        ? 'Nom! Golden perfection, so gooey & sweet~ 🌟😋'
        : stage === 'burnt'
        ? 'Oops a bit charred, still tasty with you! 😆'
        : 'Nom nom! Warm and sweet 😋♥';

    updateAndSyncSelf((prev) => ({
      ...prev,
      isRoasting: false,
      emote: 'eat_marshmallow',
      emoteExpiresAt: Date.now() + 1800,
      speechBubble: lang === 'th' ? reactionTh : reactionEn,
      speechExpiresAt: Date.now() + 5500,
    }));

    window.setTimeout(() => {
      updateAndSyncSelf((prev) => {
        if (prev.activity !== 'marshmallow') return prev;
        return {
          ...prev,
          marshmallowStage: 'none',
          marshmallowProgress: 0,
          emote: 'idle',
        };
      });
    }, 1700);
  };

  const handleStartFishing = () => {
    unlockAudioOnAction();
    const me = selfRef.current;
    if (!me) return;
    const seat = chooseFishingSeat(me);
    worldRef.current?.teleportSelfTo(seat.x, seat.z, seat.rotY);
    soundEngine.playCharacterBoop(me.character);

    updateAndSyncSelf((prev) => ({
      ...prev,
      x: seat.x,
      z: seat.z,
      rotationY: seat.rotY,
      isMoving: false,
      activity: 'fishing',
      fishingPhase: 'idle',
      marshmallowStage: 'none',
      isRoasting: false,
      emote: 'idle',
    }));
  };

  const handleCastFishingLine = () => {
    unlockAudioOnAction();
    if (fishingTimerRef.current) {
      window.clearTimeout(fishingTimerRef.current);
    }
    soundEngine.playWaterSplash();

    updateAndSyncSelf((prev) => ({
      ...prev,
      activity: 'fishing',
      fishingPhase: 'waiting',
    }));

    const waitMs = 2800 + Math.random() * 2800;
    fishingTimerRef.current = window.setTimeout(() => {
      if (selfRef.current?.activity !== 'fishing') return;
      soundEngine.playWaterSplash();
      updateAndSyncSelf((prev) => ({
        ...prev,
        fishingPhase: 'biting',
      }));

      // Fish escapes if not reeled in within 5.5 seconds
      fishingTimerRef.current = window.setTimeout(() => {
        if (
          selfRef.current?.activity === 'fishing' &&
          selfRef.current?.fishingPhase === 'biting'
        ) {
          updateAndSyncSelf((prev) => ({
            ...prev,
            fishingPhase: 'idle',
            speechBubble:
              langRef.current === 'th'
                ? 'อ๊ะ ปลาหนีไปซะแล้ว ลองใหม่อีกรอบ! 🐟'
                : 'Oh! The fish slipped away, let’s cast again! 🐟',
            speechExpiresAt: Date.now() + 4000,
          }));
        }
      }, 5500);
    }, waitMs);
  };

  const handleReelInFish = () => {
    if (fishingTimerRef.current) {
      window.clearTimeout(fishingTimerRef.current);
      fishingTimerRef.current = null;
    }
    const me = selfRef.current;
    if (!me) return;

    const fish = rollRandomFish();
    soundEngine.playGiftChime();

    const catchEvent: FishCatchEvent = {
      id: crypto.randomUUID(),
      catcherToken: me.playerToken,
      catcherName: me.displayName,
      catcherCharacter: me.character,
      fish,
      timestamp: Date.now(),
    };

    setLatestFishCatch(catchEvent);
    mpRef.current?.broadcastFishCatch(catchEvent);

    const fishTitle = lang === 'th' ? fish.nameTh : fish.nameEn;
    updateAndSyncSelf((prev) => ({
      ...prev,
      fishingPhase: 'caught',
      speechBubble:
        lang === 'th'
          ? `เย้! ตกได้ ${fish.emoji} ${fishTitle}!`
          : `Yay! Caught ${fish.emoji} ${fishTitle}!`,
      speechExpiresAt: Date.now() + 6500,
    }));
  };

  const handleSelectEmote = (emote: EmoteType) => {
    unlockAudioOnAction();
    const me = selfRef.current;
    if (!me) return;
    soundEngine.playCharacterBoop(me.character);

    // Special Synchronized Hug Handshake!
    if (emote === 'hug_waiting') {
      const partner = partnerRef.current;
      const partnerIsWaiting =
        partner?.isOnline &&
        (partner.emote === 'hug_waiting' ||
          Date.now() - partnerHugTimestampRef.current < 11000);

      if (partner && partnerIsWaiting) {
        const cx = (me.x + partner.x) / 2;
        const cz = (me.z + partner.z) / 2;
        mpRef.current?.broadcastHugMatched(cx, cz);

        const isLeft = me.playerToken < partner.playerToken;
        const myX = cx + (isLeft ? -0.38 : 0.38);
        const myRot = isLeft ? 0.62 : -0.62;
        worldRef.current?.teleportSelfTo(myX, cz, myRot);
        worldRef.current?.triggerLoveSparklesBetweenPlayers();
        soundEngine.playGiftChime();

        updateAndSyncSelf((prev) => ({
          ...prev,
          x: myX,
          z: cz,
          rotationY: myRot,
          activity: 'none',
          emote: 'hug_sync',
          emoteExpiresAt: Date.now() + 7000,
          speechBubble:
            lang === 'th' ? 'กอดกันอุ่นที่สุดเลย ♥' : 'Warmest hug ever ♥',
          speechExpiresAt: Date.now() + 6500,
        }));
        return;
      }

      mpRef.current?.broadcastHugRequest();
    }

    // Special Synchronized Hold Hands!
    if (emote === 'hold_hands' && partnerRef.current?.isOnline) {
      const partner = partnerRef.current;
      const cx = (me.x + partner.x) / 2;
      const cz = (me.z + partner.z) / 2;
      mpRef.current?.broadcastHoldHands(cx, cz);

      const isLeft = me.playerToken < partner.playerToken;
      const myX = cx + (isLeft ? -0.48 : 0.48);
      worldRef.current?.teleportSelfTo(myX, cz, 0);
      worldRef.current?.triggerLoveSparklesBetweenPlayers();

      const def = EMOTE_DEFINITIONS.hold_hands;
      updateAndSyncSelf((prev) => ({
        ...prev,
        x: myX,
        z: cz,
        rotationY: 0,
        activity: 'none',
        emote: 'hold_hands',
        emoteExpiresAt: Date.now() + def.durationMs,
        speechBubble: lang === 'th' ? def.bubbleTh : def.bubbleEn,
        speechExpiresAt: Date.now() + 6000,
      }));
      return;
    }

    if (emote === 'kiss') {
      worldRef.current?.triggerLoveSparklesBetweenPlayers();
    }

    // Rotate character to face outward toward the screen (rotY = 0) so their cute face & emote are clearly seen!
    worldRef.current?.teleportSelfTo(me.x, me.z, 0);

    const def = EMOTE_DEFINITIONS[emote];
    updateAndSyncSelf((prev) => ({
      ...prev,
      rotationY: 0,
      isMoving: false,
      activity: emote === 'sit' || emote === 'sleep' ? 'none' : prev.activity,
      emote,
      emoteExpiresAt: def ? Date.now() + def.durationMs : Date.now() + 4000,
      speechBubble: def ? (lang === 'th' ? def.bubbleTh : def.bubbleEn) : prev.speechBubble,
      speechExpiresAt: def ? Date.now() + 5000 : prev.speechExpiresAt,
    }));
  };

  const handleTakePhotoTogether = () => {
    unlockAudioOnAction();
    setActivePanel('none');
    const ev = mpRef.current?.triggerSynchronizedPhoto();
    const triggerAt = ev ? ev.triggerAt : Date.now() + 3200;
    runPhotoCountdownSequence(triggerAt);
  };

  const handleSendSpeechBubble = async (text: string) => {
    unlockAudioOnAction();
    if (!mpRef.current || !selfRef.current) return;
    soundEngine.playCharacterBoop(selfRef.current.character);
    typingRef.current = false;
    const msg = await mpRef.current.sendSpeechBubble(text);
    if (msg) {
      setMessages((prev) => [...prev, msg]);
      updateAndSyncSelf((prev) => ({
        ...prev,
        speechBubble: msg.content,
        speechExpiresAt: Date.now() + 8500,
        isTyping: false,
      }));
    }
  };

  // Typing indicator above the sender's head, synced to both players
  const typingRef = useRef(false);
  const handleTypingChange = useCallback(
    (typing: boolean) => {
      if (typingRef.current === typing) return;
      typingRef.current = typing;
      updateAndSyncSelf((prev) => ({ ...prev, isTyping: typing }));
    },
    [updateAndSyncSelf]
  );

  const handleSendChat = async (text: string) => {
    unlockAudioOnAction();
    if (!mpRef.current) return;
    typingRef.current = false;
    const msg = await mpRef.current.sendChatMessage(text);
    if (msg) {
      setMessages((prev) => [...prev, msg]);
      // Also pop the chat message above our own head (partner sees it too via sync)
      updateAndSyncSelf((prev) => ({
        ...prev,
        speechBubble: msg.content.slice(0, 140),
        speechExpiresAt: Date.now() + 8500,
        isTyping: false,
      }));
    }
  };

  const handleSendGift = async (giftId: string, note: string) => {
    unlockAudioOnAction();
    if (!mpRef.current) return;
    soundEngine.playGiftChime();
    worldRef.current?.triggerLoveSparklesBetweenPlayers();
    await mpRef.current.sendGift(giftId, note);
    showToast(
      lang === 'th'
        ? '🎁 ส่งกล่องของขวัญให้คนพิเศษแล้ว! ♥'
        : '🎁 Sent your gift box with love! ♥'
    );
  };

  const handleSaveWoodenSign = async (newText: string) => {
    const cleaned = newText.trim() || 'Our Little World ♥';
    setSignText(cleaned);
    worldRef.current?.setSignText(cleaned);
    await mpRef.current?.updateWoodenSign(cleaned);
  };

  const handleOpenEditCelebration = () => {
    setDraftCelebTitle(celebrationTitle);
    setDraftCelebSubtitle(celebrationSubtitle);
    setIsEditingCelebration(true);
  };

  const handleSaveCelebration = async (title: string, subtitle: string) => {
    const cleanTitle = title.trim() || 'HAPPY NEW YEAR 2027!';
    const cleanSub = subtitle.trim() || 'อีกหนึ่งปีที่เราได้อยู่ด้วยกัน ♥';
    setCelebrationTitle(cleanTitle);
    setCelebrationSubtitle(cleanSub);
    await mpRef.current?.updateCelebrationMessage(cleanTitle, cleanSub);
  };

  const handleOpenEditName = () => {
    if (!selfRef.current) return;
    setDraftDisplayName(selfRef.current.displayName);
    setIsEditingName(true);
  };

  const handleSaveDisplayName = async (newName: string) => {
    const cleaned = newName.trim().slice(0, 24);
    if (!cleaned || !selfRef.current) return;
    const saved = await mpRef.current?.updateDisplayName(cleaned);
    if (saved) {
      updateAndSyncSelf((prev) => ({
        ...prev,
        displayName: saved,
      }));
    }
  };

  const handleLeaveRoom = async () => {
    await mpRef.current?.leaveRoom(true);
    setRoomCode(null);
    setSelfPlayer(null);
    setPartnerPlayer(null);
    setMessages([]);
    setActivePanel('none');
    worldRef.current?.syncSelfState(null);
    worldRef.current?.syncPartnerState(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
  };

  return (
    <div
      className="relative w-screen h-screen overflow-hidden select-none"
      onPointerDown={unlockAudioOnAction}
    >
      {/* 3D Winter Wonderland WebGL Canvas */}
      <div ref={canvasContainerRef} className="fixed inset-0 z-0" />

      {/* Projected Character Name Tags & Speech Bubbles */}
      {roomCode && selfPlayer && (
        <CharacterOverlays
          lang={lang}
          overlays={overlays}
          onAcceptPartnerHug={() => handleSelectEmote('hug_waiting')}
        />
      )}

      {/* Lobby Welcome Screen when not yet in a room */}
      {(!roomCode || !selfPlayer) && (
        <LobbyModal
          lang={lang}
          onToggleLang={() => setLang((l) => (l === 'th' ? 'en' : 'th'))}
          initialInviteCode={initialInviteCode}
          transportMode={transportMode}
          onOpenSupabaseSetup={() => setShowSupabaseSetup(true)}
          onJoinOrCreate={handleJoinOrCreate}
        />
      )}

      {/* Active In-Room HUD & Interactive Systems */}
      {roomCode && selfPlayer && (
        <>
          <div className="fixed top-0 inset-x-0 z-20 pointer-events-none flex flex-col items-center">
            <TopBar
              lang={lang}
              onToggleLang={() => setLang((l) => (l === 'th' ? 'en' : 'th'))}
              roomCode={roomCode}
              connectionState={connectionState}
              transportMode={transportMode}
              selfPlayer={selfPlayer}
              partnerPlayer={partnerPlayer}
              audioSettings={audioSettings}
              onToggleMusic={() => {
                unlockAudioOnAction();
                setAudioSettings(
                  soundEngine.updateSettings({
                    musicEnabled: !audioSettings.musicEnabled,
                  })
                );
              }}
              onToggleSfx={() => {
                unlockAudioOnAction();
                setAudioSettings(
                  soundEngine.updateSettings({
                    sfxEnabled: !audioSettings.sfxEnabled,
                  })
                );
              }}
              onOpenSettings={() => setShowSettings(true)}
              onOpenEditName={handleOpenEditName}
            />

            <CountdownHUD
              lang={lang}
              snapshot={countdown}
              celebrationTitle={celebrationTitle}
              celebrationSubtitle={celebrationSubtitle}
              onOpenEditSign={() => {
                setDraftSignText(signText);
                setIsEditingSign(true);
              }}
              onOpenEditCelebration={handleOpenEditCelebration}
              showCelebrationBanner={showCelebrationBanner}
              onDismissCelebrationBanner={() => setShowCelebrationBanner(false)}
              onReopenCelebrationBanner={() => setShowCelebrationBanner(true)}
            />
          </div>

          {/* Toast Notification Pill */}
          {toastBanner && (
            <div className="fixed top-32 sm:top-36 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-4 py-2 rounded-full bg-[#101e42]/90 backdrop-blur-md border border-amber-300/40 text-xs sm:text-sm font-bold text-amber-100 shadow-xl animate-pop-in">
              {toastBanner}
            </div>
          )}

          {/* Contextual Activity Mini-Game Widgets (Strictly ONLY shown while seated at that activity!) */}
          {!selfPlayer.isMoving && selfPlayer.activity === 'campfire_sit' && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="fixed bottom-22 sm:bottom-24 left-3 sm:left-6 z-20 rounded-3xl bg-[#161c38]/90 backdrop-blur-xl border border-amber-300/35 p-3.5 shadow-2xl animate-pop-in flex items-center gap-2.5"
            >
              <button
                type="button"
                onClick={handleStartMarshmallow}
                className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-300 text-slate-950 font-extrabold text-xs shadow hover:brightness-105 transition"
              >
                🍡 {t(lang, 'actMarshmallowTitle')}
              </button>
              <button
                type="button"
                onClick={() => {
                  updateAndSyncSelf((prev) => ({
                    ...prev,
                    activity: 'none',
                    marshmallowStage: 'none',
                    marshmallowProgress: 0,
                    isRoasting: false,
                  }));
                  worldRef.current?.walkSelfTo(selfPlayer.x * 0.7, selfPlayer.z + 1.15, 0);
                }}
                className="px-3 py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-sky-200 font-semibold text-xs transition"
              >
                {t(lang, 'stopActivityBtn')}
              </button>
            </div>
          )}

          {!selfPlayer.isMoving && selfPlayer.activity === 'marshmallow' && (
            <div onPointerDown={(e) => e.stopPropagation()}>
              <MarshmallowWidget
                lang={lang}
                selfPlayer={selfPlayer}
                partnerPlayer={partnerPlayer}
                onPickStick={() =>
                  updateAndSyncSelf((prev) => {
                    if (prev.activity !== 'marshmallow' || prev.isMoving) return prev;
                    return {
                      ...prev,
                      marshmallowStage: 'raw',
                      marshmallowProgress: 4,
                      isRoasting: false,
                    };
                  })
                }
                onToggleRoasting={(roasting) =>
                  updateAndSyncSelf((prev) => {
                    if (prev.activity !== 'marshmallow' || prev.isMoving) return prev;
                    return {
                      ...prev,
                      isRoasting: roasting,
                    };
                  })
                }
                onEatMarshmallow={() => {
                  if (selfRef.current?.activity !== 'marshmallow' || selfRef.current?.isMoving) return;
                  handleEatMarshmallow();
                }}
                onStopActivity={() => {
                  updateAndSyncSelf((prev) => ({
                    ...prev,
                    activity: 'none',
                    marshmallowStage: 'none',
                    marshmallowProgress: 0,
                    isRoasting: false,
                  }));
                  worldRef.current?.walkSelfTo(selfPlayer.x * 0.7, selfPlayer.z + 1.15, 0);
                }}
              />
            </div>
          )}

          {!selfPlayer.isMoving && selfPlayer.activity === 'fishing' && (
            <div onPointerDown={(e) => e.stopPropagation()}>
              <FishingWidget
                lang={lang}
                phase={selfPlayer.fishingPhase}
                onCastLine={() => {
                  if (selfRef.current?.activity !== 'fishing' || selfRef.current?.isMoving) return;
                  handleCastFishingLine();
                }}
                onReelIn={() => {
                  if (selfRef.current?.activity !== 'fishing' || selfRef.current?.isMoving) return;
                  handleReelInFish();
                }}
                onStopActivity={() => {
                  if (fishingTimerRef.current) {
                    window.clearTimeout(fishingTimerRef.current);
                    fishingTimerRef.current = null;
                  }
                  updateAndSyncSelf((prev) => ({
                    ...prev,
                    activity: 'none',
                    fishingPhase: 'idle',
                  }));
                  worldRef.current?.walkSelfTo(selfPlayer.x * 0.7, selfPlayer.z + 1.15, 0);
                }}
              />
            </div>
          )}

          {/* Floating Dock Panels */}
          {activePanel === 'activities' && (
            <ActivitiesMenuPanel
              lang={lang}
              onSitCampfire={handleSitByCampfire}
              onStartMarshmallow={handleStartMarshmallow}
              onStartFishing={handleStartFishing}
              onOpenGift={() => setActivePanel('gift')}
              onOpenBubble={() => setActivePanel('bubble')}
              onTakePhoto={handleTakePhotoTogether}
              onClose={() => setActivePanel('none')}
            />
          )}

          {activePanel === 'interactions' && (
            <InteractionMenu
              lang={lang}
              partnerWaitingHug={partnerPlayer?.emote === 'hug_waiting'}
              onSelectEmote={handleSelectEmote}
              onTakePhoto={handleTakePhotoTogether}
              onClose={() => setActivePanel('none')}
            />
          )}

          {activePanel === 'gift' && (
            <GiftSenderModal
              lang={lang}
              onSendGift={handleSendGift}
              onClose={() => setActivePanel('none')}
            />
          )}

          {activePanel === 'bubble' && (
            <SpeechBubbleModal
              lang={lang}
              onSendBubble={handleSendSpeechBubble}
              onTypingChange={handleTypingChange}
              onClose={() => setActivePanel('none')}
            />
          )}

          {activePanel === 'chat' && (
            <ChatPanel
              lang={lang}
              selfToken={selfPlayer.playerToken}
              messages={messages}
              onSendMessage={handleSendChat}
              onTypingChange={handleTypingChange}
              onClose={() => setActivePanel('none')}
            />
          )}

          <MobileControls lang={lang} />

          <BottomDock
            lang={lang}
            activePanel={activePanel}
            unreadChatCount={unreadChat}
            isAtCampfire={
              selfPlayer.activity === 'campfire_sit' ||
              selfPlayer.activity === 'marshmallow'
            }
            onTogglePanel={(panel) => {
              if (panel === 'chat') {
                setUnreadChat(0);
              }
              setActivePanel(panel);
            }}
            onQuickCampfire={handleSitByCampfire}
          />
        </>
      )}

      {/* Synchronized Couple Photo 3-2-1 Countdown & Flash */}
      {photoCountdownSec !== null && (
        <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center">
          <div className="w-28 h-28 rounded-full bg-slate-950/70 backdrop-blur-md border-2 border-amber-300 flex items-center justify-center text-5xl font-extrabold text-amber-200 shadow-2xl animate-ping">
            {photoCountdownSec}
          </div>
        </div>
      )}
      {cameraFlash && (
        <div className="fixed inset-0 z-50 pointer-events-none bg-white transition-opacity duration-200" />
      )}
      {polaroidUrl && (
        <PolaroidResultModal
          lang={lang}
          dataUrl={polaroidUrl}
          onClose={() => setPolaroidUrl(null)}
        />
      )}

      {/* Gift Unwrapping Overlay */}
      {pendingGift && (
        <GiftUnwrapModal
          lang={lang}
          delivery={pendingGift}
          onClose={() => setPendingGift(null)}
        />
      )}

      {/* Shared Caught Fish Showcase */}
      {latestFishCatch && (
        <FishCatchShowcaseModal
          lang={lang}
          catchEvent={latestFishCatch}
          onClose={() => setLatestFishCatch(null)}
        />
      )}

      {/* Root-Level Edit Wooden Sign Modal (outside pointer-events-none, stops propagation so clicking NEVER walks!) */}
      {isEditingSign && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSaveWoodenSign(draftSignText);
              setIsEditingSign(false);
            }}
            className="w-full max-w-sm rounded-3xl bg-[#101e42] border border-amber-200/35 p-5 shadow-2xl animate-pop-in"
          >
            <h3 className="text-base font-bold text-amber-200 mb-3">
              🪧 {t(lang, 'editSignTitle')}
            </h3>
            <input
              type="text"
              maxLength={40}
              value={draftSignText}
              onChange={(e) => setDraftSignText(e.target.value)}
              placeholder="Our Little World ♥"
              autoFocus
              className="w-full rounded-2xl bg-slate-950/80 border border-sky-200/30 px-4 py-2.5 text-sm text-white select-text focus:outline-none focus:border-amber-300"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setIsEditingSign(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-sky-200 hover:bg-white/10 transition"
              >
                {t(lang, 'cancelBtn')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-300 text-slate-950 hover:bg-amber-200 transition"
              >
                {t(lang, 'saveBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Root-Level Edit Display Name Modal */}
      {isEditingName && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSaveDisplayName(draftDisplayName);
              setIsEditingName(false);
            }}
            className="w-full max-w-sm rounded-3xl bg-[#101e42] border border-sky-200/35 p-5 shadow-2xl animate-pop-in"
          >
            <h3 className="text-base font-bold text-amber-200 mb-3">
              ✏️ {t(lang, 'editNameModalTitle')}
            </h3>
            <input
              type="text"
              maxLength={24}
              value={draftDisplayName}
              onChange={(e) => setDraftDisplayName(e.target.value)}
              placeholder={t(lang, 'editNamePlaceholder')}
              autoFocus
              className="w-full rounded-2xl bg-slate-950/80 border border-sky-200/30 px-4 py-2.5 text-sm text-white select-text focus:outline-none focus:border-amber-300"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setIsEditingName(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-sky-200 hover:bg-white/10 transition"
              >
                {t(lang, 'cancelBtn')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-300 text-slate-950 hover:bg-amber-200 transition"
              >
                {t(lang, 'saveBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Root-Level Edit New Year 2027 Celebration Card Modal */}
      {isEditingCelebration && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSaveCelebration(draftCelebTitle, draftCelebSubtitle);
              setIsEditingCelebration(false);
            }}
            className="w-full max-w-md rounded-3xl bg-[#101e42] border border-amber-200/35 p-5 shadow-2xl animate-pop-in space-y-3.5"
          >
            <h3 className="text-base font-bold text-amber-200">
              🎉 {t(lang, 'editCelebrationModalTitle')}
            </h3>

            <div>
              <label className="block text-xs font-semibold text-sky-200 mb-1">
                {t(lang, 'celebrationTitleLabel')}
              </label>
              <input
                type="text"
                maxLength={60}
                value={draftCelebTitle}
                onChange={(e) => setDraftCelebTitle(e.target.value)}
                placeholder="HAPPY NEW YEAR 2027!"
                autoFocus
                className="w-full rounded-2xl bg-slate-950/80 border border-sky-200/30 px-4 py-2.5 text-sm text-white select-text focus:outline-none focus:border-amber-300"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-sky-200 mb-1">
                {t(lang, 'celebrationSubtitleLabel')}
              </label>
              <input
                type="text"
                maxLength={90}
                value={draftCelebSubtitle}
                onChange={(e) => setDraftCelebSubtitle(e.target.value)}
                placeholder="อีกหนึ่งปีที่เราได้อยู่ด้วยกัน ♥"
                className="w-full rounded-2xl bg-slate-950/80 border border-sky-200/30 px-4 py-2.5 text-sm text-white select-text focus:outline-none focus:border-amber-300"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditingCelebration(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-sky-200 hover:bg-white/10 transition"
              >
                {t(lang, 'cancelBtn')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-300 text-slate-950 hover:bg-amber-200 transition"
              >
                {t(lang, 'saveBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Settings & Developer Test Mode Modal */}
      {showSettings && (
        <SettingsModal
          lang={lang}
          onToggleLang={() => setLang((l) => (l === 'th' ? 'en' : 'th'))}
          audioSettings={audioSettings}
          onUpdateAudio={(partial) => {
            unlockAudioOnAction();
            setAudioSettings(soundEngine.updateSettings(partial));
          }}
          isDevPreviewActive={countdown.isDevTestMode}
          onStartDevPreview={() => {
            countdownEngine.startDeveloperPreview(10);
            setCountdown(countdownEngine.getSnapshot());
          }}
          onStopDevPreview={() => {
            countdownEngine.stopDeveloperPreview();
            const snap = countdownEngine.getSnapshot();
            setCountdown(snap);
            setShowCelebrationBanner(snap.isNewYear2027);
            worldRef.current?.setNewYear2027State(snap.isNewYear2027);
          }}
          transportMode={transportMode}
          onOpenSupabaseGuide={() => {
            setShowSettings(false);
            setShowSupabaseSetup(true);
          }}
          inRoom={Boolean(roomCode && selfPlayer)}
          onOpenEditName={handleOpenEditName}
          onOpenEditCelebration={handleOpenEditCelebration}
          onLeaveRoom={handleLeaveRoom}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Supabase Setup Guide & Runtime Key Connector */}
      {showSupabaseSetup && (
        <SupabaseSetupModal
          lang={lang}
          onConfigChanged={() => {
            if (mpRef.current) {
              setTransportMode(mpRef.current.getTransportMode());
            }
          }}
          onClose={() => setShowSupabaseSetup(false)}
        />
      )}
    </div>
  );
};

export default App;
