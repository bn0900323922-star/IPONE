import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CompanionDecor, CompanionOutfit, LoadAction, LoadEmotion } from '../../types';
import bgTwilightRoom from '../../assets/images/emptybox_bg_twilight_room_1796737252323.jpg';
import bgRainyCorridor from '../../assets/images/emptybox_bg_rainy_corridor_1796737253975.jpg';
import bgRooftopDusk from '../../assets/images/emptybox_bg_rooftop_dusk_1796737255888.jpg';
import bgWindowCafe from '../../assets/images/emptybox_bg_window_cafe_1796737256130.jpg';

export type TouchInteractionZone = 'pet_head' | 'poke_cheek' | 'caught_peek' | 'touch_outfit';
type SelfActivity = 'attentive' | 'reading' | 'window_gaze';

const defringedSpriteCache = new Map<string, string>();

function defringeSprite(src: string): Promise<string> {
  const cached = defringedSpriteCache.get(src);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxH = 1400;
        const scale = img.naturalHeight > maxH ? maxH / img.naturalHeight : 1;
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;

        const isNearWhite = (r: number, g: number, b: number, minLum: number, maxSpread = 36) => {
          const mx = Math.max(r, g, b);
          const mn = Math.min(r, g, b);
          return mn >= minLum && mx - mn <= maxSpread;
        };

        // Pass 1: clean faint semi-transparent white halo pixels & un-premultiply white matte
        for (let i = 0; i < d.length; i += 4) {
          const a = d[i + 3];
          if (a === 0) continue;
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          if (a < 244) {
            if (isNearWhite(r, g, b, 184, 42)) {
              d[i + 3] = a < 165 ? 0 : Math.round((a - 165) * 0.4);
            } else {
              const af = a / 255;
              d[i] = Math.max(0, Math.min(255, Math.round((r - 255 * (1 - af)) / af)));
              d[i + 1] = Math.max(0, Math.min(255, Math.round((g - 255 * (1 - af)) / af)));
              d[i + 2] = Math.max(0, Math.min(255, Math.round((b - 255 * (1 - af)) / af)));
              if (a < 48) d[i + 3] = 0;
            }
          }
        }

        // Pass 2: 3-ring perimeter shave for hard opaque white cutout rims touching alpha=0
        const alphaSnap = new Uint8ClampedArray(w * h);
        for (let ring = 0; ring < 3; ring++) {
          for (let p = 0; p < w * h; p++) alphaSnap[p] = d[p * 4 + 3];
          const minLum = ring === 0 ? 190 : ring === 1 ? 204 : 216;
          for (let y = 1; y < h - 1; y++) {
            const row = y * w;
            for (let x = 1; x < w - 1; x++) {
              const p = row + x;
              const a = alphaSnap[p];
              if (a === 0) continue;
              const touchesTransparent =
                alphaSnap[p - 1] < 36 ||
                alphaSnap[p + 1] < 36 ||
                alphaSnap[p - w] < 36 ||
                alphaSnap[p + w] < 36 ||
                alphaSnap[p - w - 1] < 36 ||
                alphaSnap[p - w + 1] < 36 ||
                alphaSnap[p + w - 1] < 36 ||
                alphaSnap[p + w + 1] < 36;
              if (!touchesTransparent) continue;
              const idx = p * 4;
              if (isNearWhite(d[idx], d[idx + 1], d[idx + 2], minLum, 42)) {
                d[idx + 3] = ring < 2 ? 0 : Math.round(a * 0.25);
              }
            }
          }
        }

        // Pass 3: hair-zone bright edge decontamination & enclosed white speck cleanup (protects face/eyes box)
        for (let p = 0; p < w * h; p++) alphaSnap[p] = d[p * 4 + 3];
        const hairBottomY = Math.round(h * 0.38);
        const faceTopY = Math.round(h * 0.115);
        const faceBotY = Math.round(h * 0.245);
        const faceLeftX = Math.round(w * 0.37);
        const faceRightX = Math.round(w * 0.63);
        for (let y = 2; y < hairBottomY - 2; y++) {
          const row = y * w;
          for (let x = 2; x < w - 2; x++) {
            if (y >= faceTopY && y <= faceBotY && x >= faceLeftX && x <= faceRightX) continue;
            const p = row + x;
            const a = alphaSnap[p];
            if (a === 0) continue;
            const idx = p * 4;
            const r = d[idx];
            const g = d[idx + 1];
            const b = d[idx + 2];
            if (!isNearWhite(r, g, b, 178, 44)) continue;
            const nearTrans =
              alphaSnap[p - 1] < 120 ||
              alphaSnap[p + 1] < 120 ||
              alphaSnap[p - w] < 120 ||
              alphaSnap[p + w] < 120 ||
              alphaSnap[p - 2] < 80 ||
              alphaSnap[p + 2] < 80;
            let darkR = 0;
            let darkG = 0;
            let darkB = 0;
            let darkCount = 0;
            const offsets = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1, -2, 2, -2 * w, 2 * w];
            for (const off of offsets) {
              const np = p + off;
              if (alphaSnap[np] > 200) {
                const ni = np * 4;
                const nLum = (d[ni] + d[ni + 1] + d[ni + 2]) / 3;
                if (nLum < 125) {
                  darkR += d[ni];
                  darkG += d[ni + 1];
                  darkB += d[ni + 2];
                  darkCount++;
                }
              }
            }
            if (nearTrans && (darkCount >= 1 || Math.min(r, g, b) > 202)) {
              if (Math.min(r, g, b) > 212) {
                d[idx + 3] = 0;
              } else if (darkCount > 0) {
                d[idx] = Math.round(darkR / darkCount);
                d[idx + 1] = Math.round(darkG / darkCount);
                d[idx + 2] = Math.round(darkB / darkCount);
                d[idx + 3] = Math.round(a * 0.5);
              }
            } else if (darkCount >= 5 && Math.min(r, g, b) > 205) {
              // Tiny trapped white cutout speck inside hair strands
              d[idx] = Math.round(darkR / darkCount);
              d[idx + 1] = Math.round(darkG / darkCount);
              d[idx + 2] = Math.round(darkB / darkCount);
            }
          }
        }

        // Pass 4: gently feather remaining 1px bright outline edge against darker inward neighbor
        for (let p = 0; p < w * h; p++) alphaSnap[p] = d[p * 4 + 3];
        for (let y = 1; y < h - 1; y++) {
          const row = y * w;
          for (let x = 1; x < w - 1; x++) {
            const p = row + x;
            const a = alphaSnap[p];
            if (a === 0) continue;
            const touchesEmpty =
              alphaSnap[p - 1] === 0 ||
              alphaSnap[p + 1] === 0 ||
              alphaSnap[p - w] === 0 ||
              alphaSnap[p + w] === 0;
            if (!touchesEmpty) continue;
            const idx = p * 4;
            const lum = (d[idx] + d[idx + 1] + d[idx + 2]) / 3;
            if (lum > 165) {
              let darkR = 0;
              let darkG = 0;
              let darkB = 0;
              let count = 0;
              const nbs = [p - 1, p + 1, p - w, p + w];
              for (const nb of nbs) {
                if (alphaSnap[nb] > 210) {
                  const ni = nb * 4;
                  const nLum = (d[ni] + d[ni + 1] + d[ni + 2]) / 3;
                  if (nLum < 150) {
                    darkR += d[ni];
                    darkG += d[ni + 1];
                    darkB += d[ni + 2];
                    count++;
                  }
                }
              }
              if (count > 0) {
                d[idx] = Math.round(darkR / count);
                d[idx + 1] = Math.round(darkG / count);
                d[idx + 2] = Math.round(darkB / count);
                d[idx + 3] = Math.round(a * 0.55);
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const url = canvas.toDataURL('image/png');
        defringedSpriteCache.set(src, url);
        resolve(url);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

interface OutfitCalibration {
  id: CompanionOutfit;
  label: string;
  src: string;
  aspectRatio: number;
  leftEye: { x: number; y: number };
  rightEye: { x: number; y: number };
  mouth: { x: number; y: number; w: number; angle: number };
  skinLipHex: string;
  hasNativeSmile: boolean;
}

export const OUTFIT_CONFIG: Record<CompanionOutfit, OutfitCalibration> = {
  casual: {
    id: 'casual',
    label: '宽松服',
    src: '/assets/sprites/load_casual.png',
    aspectRatio: 1170 / 2102,
    leftEye: { x: 44.23, y: 15.7 },
    rightEye: { x: 54.66, y: 14.77 },
    mouth: { x: 50.45, y: 20.54, w: 3.45, angle: -4.5 },
    skinLipHex: '#F1EDE5',
    hasNativeSmile: false,
  },
  uniform: {
    id: 'uniform',
    label: '校服',
    src: '/assets/sprites/load_uniform.png',
    aspectRatio: 1174 / 2148,
    leftEye: { x: 44.21, y: 16.9 },
    rightEye: { x: 54.73, y: 16.01 },
    mouth: { x: 50.55, y: 21.56, w: 3.55, angle: -4.5 },
    skinLipHex: '#EFECE3',
    hasNativeSmile: false,
  },
  outing: {
    id: 'outing',
    label: '出门服',
    src: '/assets/sprites/load_outing.png',
    aspectRatio: 1180 / 2133,
    leftEye: { x: 44.07, y: 16.13 },
    rightEye: { x: 54.53, y: 15.24 },
    mouth: { x: 50.3, y: 20.6, w: 4.3, angle: -5.2 },
    skinLipHex: '#EFEBE3',
    hasNativeSmile: true,
  },
};

export const DECOR_OPTIONS: Array<{ id: CompanionDecor; label: string }> = [
  { id: 'home_kt1', label: '午后窗边' },
  { id: 'street_dusk', label: '黄昏天台' },
  { id: 'bedroom_quiet', label: '暮色卧室' },
  { id: 'rooftop_corridor', label: '雨天长廊' },
];

export function normalizeCompanionDecor(decor?: CompanionDecor): CompanionDecor {
  switch (decor) {
    case 'street_dusk':
    case 'night_kt1':
      return 'street_dusk';
    case 'bedroom_quiet':
    case 'student_desk':
      return 'bedroom_quiet';
    case 'rooftop_corridor':
    case 'minimal':
      return 'rooftop_corridor';
    case 'home_kt1':
    case 'window_tea':
    default:
      return 'home_kt1';
  }
}

const DECOR_IMAGE_MAP: Record<'home_kt1' | 'street_dusk' | 'bedroom_quiet' | 'rooftop_corridor', string> = {
  home_kt1: bgWindowCafe,
  street_dusk: bgRooftopDusk,
  bedroom_quiet: bgTwilightRoom,
  rooftop_corridor: bgRainyCorridor,
};

interface LoadLive2DStageProps {
  outfit: CompanionOutfit;
  decor: CompanionDecor;
  emotion: LoadEmotion;
  action: LoadAction;
  actionSeq: number;
  isTypingByUser: boolean;
  isCharacterSpeaking: boolean;
  characterName: string;
  cameraMonitorEnabled?: boolean;
  onCameraSnapshot?: (base64Jpeg: string) => void;
  onInteract: (zone: TouchInteractionZone) => void;
}

const DecoratedBackdrop: React.FC<{ decor: CompanionDecor }> = ({ decor }) => {
  const normalized = normalizeCompanionDecor(decor) as
    | 'home_kt1'
    | 'street_dusk'
    | 'bedroom_quiet'
    | 'rooftop_corridor';
  const imgSrc = DECOR_IMAGE_MAP[normalized] || DECOR_IMAGE_MAP.home_kt1;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden bg-white">
      <img
        src={imgSrc}
        alt=""
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-center scale-[1.02]"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/15" />
    </div>
  );
};

export const LoadLive2DStage: React.FC<LoadLive2DStageProps> = ({
  outfit,
  decor,
  emotion,
  action,
  actionSeq,
  isTypingByUser,
  isCharacterSpeaking,
  characterName,
  cameraMonitorEnabled = true,
  onCameraSnapshot,
  onInteract,
}) => {
  const cal = OUTFIT_CONFIG[outfit];

  const bodyRigRef = useRef<HTMLDivElement>(null);
  const headAnchorRef = useRef<HTMLDivElement>(null);
  const leftEyeRef = useRef<HTMLDivElement>(null);
  const rightEyeRef = useRef<HTMLDivElement>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });

  const [localEmotionOverride, setLocalEmotionOverride] = useState<LoadEmotion | null>(null);
  const [selfActivity, setSelfActivity] = useState<SelfActivity>('attentive');
  const [showPatWarmth, setShowPatWarmth] = useState(false);
  const [touchWave, setTouchWave] = useState<{ x: number; y: number; id: number } | null>(null);
  const [cleanSprites, setCleanSprites] = useState<Record<string, string>>({});

  useLayoutEffect(() => {
    if (bodyRigRef.current) {
      bodyRigRef.current.style.transform = 'translate3d(-12px, 0px, 0) rotate(0deg) scale(1)';
    }
  }, []);

  // Preload & defringe 3 clean reference sprites (removes white halo edges)
  useEffect(() => {
    let active = true;
    (Object.values(OUTFIT_CONFIG) as OutfitCalibration[]).forEach((item) => {
      void defringeSprite(item.src).then((cleanUrl) => {
        if (!active) return;
        setCleanSprites((prev) => (prev[item.src] === cleanUrl ? prev : { ...prev, [item.src]: cleanUrl }));
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const phys = useRef({
    pointerX: 0,
    pointerY: 0,
    camGazeX: 0,
    camGazeY: 0,
    camActive: false,
    glanceDownOffset: 0,
    smoothGazeX: 0,
    smoothGazeY: 0,
    smoothX: 0,
    smoothY: 0,
    curX: -12,
    curY: 0,
    curTilt: 0,
    curScale: 1,
    prevTimeMs: 0,
    targetDipY: 0,
    targetTilt: 0,
    targetPushX: 0,
    lastUserActivityAt: Date.now(),
    isPetting: false,
    petZone: null as TouchInteractionZone | null,
    currentAction: 'none' as LoadAction,
    actionStartMs: 0,
    isSpeaking: false,
    activeEmotion: 'gentle_peek' as LoadEmotion,
    selfActivity: 'attentive' as SelfActivity,
    isTyping: false,
  });

  const activeEmotion: LoadEmotion = localEmotionOverride || emotion;
  phys.current.activeEmotion = activeEmotion;
  phys.current.selfActivity = selfActivity;
  phys.current.isTyping = isTypingByUser;

  const onSnapshotRef = useRef(onCameraSnapshot);
  onSnapshotRef.current = onCameraSnapshot;

  // Live Camera Sight Tracking & Optional Monitoring (ONLY active when cameraMonitorEnabled is true)
  useEffect(() => {
    if (!cameraMonitorEnabled) {
      phys.current.camActive = false;
      phys.current.camGazeX = 0;
      phys.current.camGazeY = 0;
      return;
    }

    let cancelled = false;
    let activeStream: MediaStream | null = null;
    let pollTimer: number | null = null;
    let lastSnapAt = 0;

    const startCameraTracking = async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: 'user' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        activeStream = stream;
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.srcObject = stream;
        await video.play().catch(() => {});

        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 24;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        const snapCanvas = document.createElement('canvas');
        snapCanvas.width = 320;
        snapCanvas.height = 240;
        const snapCtx = snapCanvas.getContext('2d');

        phys.current.camActive = true;
        pollTimer = window.setInterval(() => {
          if (cancelled || video.readyState < 2) return;
          ctx.drawImage(video, 0, 0, 32, 24);
          const data = ctx.getImageData(0, 0, 32, 24).data;
          let sumX = 0;
          let sumY = 0;
          let totalW = 0;
          for (let y = 0; y < 24; y++) {
            for (let x = 0; x < 32; x++) {
              const i = (y * 32 + x) * 4;
              const r = data[i];
              const g = data[i + 1];
              const b = data[i + 2];
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              const skinScore = r > g && g > b * 0.85 ? 1.5 : 1.0;
              const w = lum > 65 ? (lum / 255) * skinScore : 0;
              if (w > 0) {
                sumX += x * w;
                sumY += y * w;
                totalW += w;
              }
            }
          }
          if (totalW > 10) {
            const cx = sumX / totalW;
            const cy = sumY / totalW;
            const nx = Math.max(-1, Math.min(1, (16 - cx) / 10));
            const ny = Math.max(-1, Math.min(1, (cy - 12) / 8));
            phys.current.camGazeX = nx;
            phys.current.camGazeY = ny;
          }

          if (onSnapshotRef.current && snapCtx && Date.now() - lastSnapAt > 18000) {
            lastSnapAt = Date.now();
            snapCtx.drawImage(video, 0, 0, 320, 240);
            const dataUrl = snapCanvas.toDataURL('image/jpeg', 0.65);
            const b64 = dataUrl.split(',')[1] || '';
            if (b64) onSnapshotRef.current(b64);
          }
        }, 120);
      } catch {
        phys.current.camActive = false;
      }
    };

    void startCameraTracking();
    return () => {
      cancelled = true;
      phys.current.camActive = false;
      if (pollTimer) window.clearInterval(pollTimer);
      if (activeStream) activeStream.getTracks().forEach((t) => t.stop());
    };
  }, [cameraMonitorEnabled]);

  // Periodic mischievous downward glance ("偶尔还会小调皮的把视线往下瞄")
  useEffect(() => {
    let glanceOffTimer: number | null = null;
    let nextTimer: number | null = null;

    const scheduleGlance = () => {
      const waitMs = 7500 + Math.random() * 6500;
      nextTimer = window.setTimeout(() => {
        phys.current.glanceDownOffset = 1.25;
        glanceOffTimer = window.setTimeout(() => {
          phys.current.glanceDownOffset = 0;
          scheduleGlance();
        }, 1350);
      }, waitMs);
    };

    scheduleGlance();
    return () => {
      if (glanceOffTimer) clearTimeout(glanceOffTimer);
      if (nextTimer) clearTimeout(nextTimer);
    };
  }, []);

  useEffect(() => {
    if (isTypingByUser || isCharacterSpeaking) {
      phys.current.lastUserActivityAt = Date.now();
      setSelfActivity('attentive');
    }
  }, [isTypingByUser, isCharacterSpeaking]);

  useEffect(() => {
    phys.current.isSpeaking = isCharacterSpeaking;
  }, [isCharacterSpeaking]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const p = phys.current;
      if (p.isSpeaking || p.isTyping || p.isPetting || p.currentAction !== 'none') return;
      const idleSec = (Date.now() - p.lastUserActivityAt) / 1000;
      if (idleSec < 7) {
        setSelfActivity('attentive');
        return;
      }
      const pool: SelfActivity[] = ['reading', 'window_gaze', 'attentive'];
      setSelfActivity((prev) => {
        const candidates = pool.filter((item) => item !== prev);
        return candidates[Math.floor(Math.random() * candidates.length)];
      });
    }, 7600);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!action || action === 'none') return;
    phys.current.currentAction = action;
    phys.current.actionStartMs = performance.now();
    if (action === 'read_notes') setSelfActivity('reading');
    else if (action === 'window_gaze') setSelfActivity('window_gaze');
    else setSelfActivity('attentive');

    if (action === 'pat_head') {
      setShowPatWarmth(true);
    }
    const duration =
      action === 'stretch' ? 3200 : action === 'pat_head' ? 2600 : action === 'read_notes' ? 3000 : 2400;
    const t = window.setTimeout(() => {
      if (phys.current.currentAction === action) {
        phys.current.currentAction = 'none';
      }
      setShowPatWarmth(false);
    }, duration);
    return () => clearTimeout(t);
  }, [action, actionSeq]);

  // Smooth 60fps damped Live2D body sway + camera/pointer pupil gaze (ZERO blinking & ZERO mouth-flapping)
  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();
    phys.current.prevTimeMs = startTime;

    const tick = (now: number) => {
      const p = phys.current;
      const frameDt = Math.max(0.004, Math.min(0.045, (now - p.prevTimeMs) / 1000));
      p.prevTimeMs = now;
      const t = (now - startTime) / 1000;

      const pointerLerp = 1 - Math.exp(-5.0 * frameDt);
      p.smoothX += (p.pointerX - p.smoothX) * pointerLerp;
      p.smoothY += (p.pointerY - p.smoothY) * pointerLerp;

      const rawGazeX = p.camActive ? p.camGazeX * 0.72 + p.smoothX * 0.28 : p.smoothX;
      const rawGazeY = p.camActive ? p.camGazeY * 0.72 + p.smoothY * 0.28 : p.smoothY;
      const gazeLerp = 1 - Math.exp(-7.5 * frameDt);
      p.smoothGazeX += (rawGazeX - p.smoothGazeX) * gazeLerp;
      p.smoothGazeY += (rawGazeY - p.smoothGazeY) * gazeLerp;

      const actSelf = p.selfActivity;

      // Minimal body sway (nearly still, very subtle vertical breath) + natural left-right eyeball movement
      const idleBreathY = Math.sin(t * 1.15) * 0.45;
      let targetX = -12 + p.targetPushX * 0.22;
      let targetY = idleBreathY + p.targetDipY * 0.25;
      let targetTilt = p.targetTilt * 0.18;
      let targetScale = 1;

      if (p.currentAction !== 'none') {
        const dt = (now - p.actionStartMs) / 1000;
        if (p.currentAction === 'stretch') {
          const env = Math.sin(Math.min(1, dt / 3.2) * Math.PI);
          targetY += -1.0 * env;
        } else if (p.currentAction === 'pat_head') {
          const env = Math.sin(Math.min(1, dt / 2.6) * Math.PI);
          targetY += -0.6 * env;
          targetScale += 0.004 * env;
        } else if (p.currentAction === 'lean_in') {
          const env = Math.sin(Math.min(1, dt / 2.4) * Math.PI);
          targetScale += 0.006 * env;
        } else if (p.currentAction === 'head_tilt') {
          const env = Math.sin(Math.min(1, dt / 2.4) * Math.PI);
          targetTilt += 0.45 * env;
        }
      } else if (p.isTyping) {
        targetScale += 0.002;
      }

      const bodyEase = 1 - Math.exp(-6.0 * frameDt);
      p.curX += (targetX - p.curX) * bodyEase;
      p.curY += (targetY - p.curY) * bodyEase;
      p.curTilt += (targetTilt - p.curTilt) * bodyEase;
      p.curScale += (targetScale - p.curScale) * bodyEase;

      if (bodyRigRef.current) {
        bodyRigRef.current.style.transform = `translate3d(${p.curX.toFixed(2)}px, ${p.curY.toFixed(
          2
        )}px, 0) rotate(${p.curTilt.toFixed(3)}deg) scale(${p.curScale.toFixed(4)})`;
      }

      // Smooth horizontal eyeball gaze (combines natural idle left-right scanning + pointer/camera gaze)
      const idleScanX =
        actSelf === 'window_gaze'
          ? -1.8 + Math.sin(t * 0.55) * 0.4
          : Math.sin(t * 0.65) * 1.45 + Math.sin(t * 0.27) * 0.65;
      const gazeOffsetX = Math.max(-2.6, Math.min(2.6, idleScanX + p.smoothGazeX * 1.6));
      const gazeOffsetY = Math.max(
        -0.7,
        Math.min(1.0, p.smoothGazeY * 0.45 + (actSelf === 'reading' ? 0.5 : 0) + p.glanceDownOffset * 0.25)
      );
      const eyeTransform = `translate3d(${gazeOffsetX.toFixed(2)}px, ${gazeOffsetY.toFixed(2)}px, 0)`;
      if (leftEyeRef.current) leftEyeRef.current.style.transform = eyeTransform;
      if (rightEyeRef.current) rightEyeRef.current.style.transform = eyeTransform;

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const classifyTouchZone = (clientY: number): TouchInteractionZone => {
    const rect = headAnchorRef.current?.getBoundingClientRect();
    if (!rect) return 'touch_outfit';
    const relY = (clientY - rect.top) / rect.height;
    if (relY < 0.16) return 'pet_head';
    if (relY < 0.265) {
      return activeEmotion === 'gentle_peek' || activeEmotion === 'peek'
        ? 'caught_peek'
        : 'poke_cheek';
    }
    return 'touch_outfit';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = headAnchorRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    const hitHead = relX >= 0.3 && relX <= 0.7 && relY >= 0.02 && relY <= 0.28;
    const hitTorso = relX >= 0.22 && relX <= 0.78 && relY > 0.28 && relY <= 0.74;
    if (!hitHead && !hitTorso) {
      return;
    }

    // Require double-click / double-tap within 380ms to trigger touch interaction
    const nowMs = Date.now();
    const prevTap = lastTapRef.current;
    const isDoubleTap =
      nowMs - prevTap.time <= 380 && Math.hypot(e.clientX - prevTap.x, e.clientY - prevTap.y) <= 44;
    if (!isDoubleTap) {
      lastTapRef.current = { time: nowMs, x: e.clientX, y: e.clientY };
      return;
    }
    lastTapRef.current = { time: 0, x: 0, y: 0 };

    const p = phys.current;
    p.lastUserActivityAt = nowMs;
    setSelfActivity('attentive');
    p.isPetting = true;

    const stageRect = e.currentTarget.getBoundingClientRect();
    setTouchWave({
      x: e.clientX - stageRect.left,
      y: e.clientY - stageRect.top,
      id: nowMs,
    });

    const zone = classifyTouchZone(e.clientY);
    p.petZone = zone;

    if (zone === 'pet_head') {
      p.targetDipY = 3.2;
      p.targetPushX = 2.4;
      p.targetTilt = 2.6;
      setLocalEmotionOverride('blush');
      setShowPatWarmth(true);
    } else if (zone === 'caught_peek') {
      p.targetDipY = -1.8;
      p.targetPushX = -4.2;
      p.targetTilt = -1.8;
      setLocalEmotionOverride('peek');
    } else if (zone === 'poke_cheek') {
      p.targetPushX = -4.0;
      p.targetDipY = 1.0;
      p.targetTilt = 1.8;
      setLocalEmotionOverride('blush');
    } else {
      p.targetDipY = -1.0;
      p.targetPushX = -3.4;
      p.targetTilt = -1.2;
      setLocalEmotionOverride('neutral');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const p = phys.current;
    p.pointerX = Math.max(-1, Math.min(1, nx));
    p.pointerY = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerUp = () => {
    const p = phys.current;
    if (!p.isPetting) return;
    const zone = p.petZone || 'pet_head';
    p.isPetting = false;
    p.petZone = null;
    p.lastUserActivityAt = Date.now();

    p.targetDipY = 0;
    p.targetTilt = 0;
    p.targetPushX = 0;

    if (zone === 'pet_head') {
      window.setTimeout(() => setShowPatWarmth(false), 1600);
    }

    window.setTimeout(() => {
      setLocalEmotionOverride(null);
    }, 2000);

    onInteract(zone);
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => {
        phys.current.pointerX = 0;
        phys.current.pointerY = 0;
        if (phys.current.isPetting) handlePointerUp();
      }}
      className="relative w-full h-full flex items-start justify-center overflow-hidden touch-none cursor-grab active:cursor-grabbing"
    >
      <DecoratedBackdrop decor={decor} />

      {showPatWarmth && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[6%] left-[24%] right-[24%] z-20 flex justify-center"
        >
          <div
            className="w-28 h-12 rounded-full blur-xl opacity-85 animate-pulse"
            style={{
              background:
                'radial-gradient(circle, rgba(245,194,142,0.6) 0%, rgba(244,174,146,0.26) 60%, transparent 100%)',
            }}
          />
        </div>
      )}

      {/* Full Half-Body VN Sprite Stage (Direct Facial Expression Projections, Camera Eye Tracking) */}
      <div className="relative h-[160%] pt-[3%] flex items-start justify-center pointer-events-none">
        <div
          ref={bodyRigRef}
          style={{ aspectRatio: String(cal.aspectRatio) }}
          className="relative h-full max-w-none origin-top will-change-transform pointer-events-auto"
        >
          <div ref={headAnchorRef} className="relative w-full h-full">
            <img
              src={cleanSprites[cal.src] || cal.src}
              alt={characterName}
              draggable={false}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain select-none"
            />
            {/* Subtle calibrated left-right eyeball gaze shimmer overlays */}
            <div
              aria-hidden="true"
              style={{ left: `${cal.leftEye.x}%`, top: `${cal.leftEye.y}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[3.6%] h-[1.4%] overflow-hidden rounded-full flex items-center justify-center"
            >
              <div ref={leftEyeRef} className="w-[46%] h-[82%] rounded-full bg-zinc-950/38 will-change-transform flex items-start justify-end p-[1px]">
                <span className="w-[38%] h-[38%] rounded-full bg-white/70" />
              </div>
            </div>
            <div
              aria-hidden="true"
              style={{ left: `${cal.rightEye.x}%`, top: `${cal.rightEye.y}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[3.6%] h-[1.4%] overflow-hidden rounded-full flex items-center justify-center"
            >
              <div ref={rightEyeRef} className="w-[46%] h-[82%] rounded-full bg-zinc-950/38 will-change-transform flex items-start justify-end p-[1px]">
                <span className="w-[38%] h-[38%] rounded-full bg-white/70" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {touchWave && (
        <span
          key={touchWave.id}
          style={{ left: touchWave.x - 14, top: touchWave.y - 14 }}
          className="pointer-events-none absolute z-30 w-7 h-7 rounded-full border border-white/65 animate-ping"
        />
      )}
    </div>
  );
};
