import React, { useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Plus,
  Trash2,
  Music,
  Upload,
  ExternalLink,
  Search,
  Headphones,
  Image as ImageIcon,
  Heart,
  Send,
  RotateCcw,
  X,
} from 'lucide-react';
import { CharacterCard, EngineConfig, MusicTrackItem, UserPersona } from '../../types';
import { AppHeader } from '../AppHeader';
import { AvatarImg } from '../AvatarImg';
import { compressImageFile } from '../../utils/imageCompress';
import { toCustomApiPayload } from '../../utils/apiClient';
import { cleanStrictSpokenText } from '../../utils/promptBuilder';

interface MusicAppProps {
  timeText: string;
  tracks: MusicTrackItem[];
  activeTrackId: string;
  isPlaying: boolean;
  activeCharacter?: CharacterCard;
  userPersona?: UserPersona;
  engine?: EngineConfig;
  onBoostMood?: (delta: number) => void;
  onBack: () => void;
  onSelectTrack: (trackId: string) => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onAddTrack: (track: MusicTrackItem) => void;
  onDeleteTrack: (trackId: string) => void;
}

const ACCENT_PALETTES = [
  { from: '#F4F4F5', to: '#E4E4E7' },
  { from: '#FEF2F2', to: '#FEE2E2' },
  { from: '#EFF6FF', to: '#DBEAFE' },
  { from: '#F5F3FF', to: '#EDE9FE' },
  { from: '#ECFDF5', to: '#D1FAE5' },
];

const LISTEN_BG_KEY = 'xiaoshouji_listen_together_bg_v1';

const PRESET_LISTEN_BGS: Array<{ id: string; label: string; css: string; darkText: boolean }> = [
  {
    id: 'lavender_mist',
    label: '浅紫雾空',
    css: 'linear-gradient(160deg, #F3E8FF 0%, #E9D5FF 42%, #DDD6FE 100%)',
    darkText: true,
  },
  {
    id: 'night_violet',
    label: '暮夜星紫',
    css: 'linear-gradient(160deg, #1E1B4B 0%, #312E81 48%, #4C1D95 100%)',
    darkText: false,
  },
  {
    id: 'cloud_white',
    label: '奶白微光',
    css: 'linear-gradient(165deg, #FFFFFF 0%, #F4F4F8 55%, #E7E5F4 100%)',
    darkText: true,
  },
  {
    id: 'sakura_dusk',
    label: '樱粉晚霞',
    css: 'linear-gradient(160deg, #FFE4E6 0%, #FBCFE8 48%, #E9D5FF 100%)',
    darkText: true,
  },
  {
    id: 'rainy_slate',
    label: '雨夜蓝灰',
    css: 'linear-gradient(165deg, #0F172A 0%, #1E293B 50%, #334155 100%)',
    darkText: false,
  },
];

interface SavedListenBg {
  presetId: string;
  customImage?: string;
}

function loadListenBg(): SavedListenBg {
  try {
    const raw = localStorage.getItem(LISTEN_BG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedListenBg>;
      return {
        presetId: parsed.presetId || 'lavender_mist',
        customImage: parsed.customImage || undefined,
      };
    }
  } catch {
    // ignore
  }
  return { presetId: 'lavender_mist' };
}

function saveListenBg(next: SavedListenBg) {
  try {
    localStorage.setItem(LISTEN_BG_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

/** Crisp Bluetooth Earbud SVG (Left / Right) styled for NetEase Listen Together */
const BluetoothEarbudIcon: React.FC<{ side: 'left' | 'right'; light?: boolean }> = ({
  side,
  light = false,
}) => {
  const stroke = light ? '#FFFFFF' : '#5B21B6';
  const fill = light ? 'rgba(255,255,255,0.92)' : '#FFFFFF';
  const accent = light ? '#DDD6FE' : '#A78BFA';
  return (
    <div
      className={`flex flex-col items-center gap-0.5 shrink-0 ${
        side === 'left' ? '-rotate-12' : 'rotate-12'
      }`}
      title={side === 'left' ? '左耳蓝牙耳机已连接' : '右耳蓝牙耳机已连接'}
    >
      <svg
        viewBox="0 0 28 34"
        className="w-6 h-7 drop-shadow-sm"
        style={{ transform: side === 'right' ? 'scaleX(-1)' : undefined }}
        aria-hidden="true"
      >
        {/* Earbud head */}
        <path
          d="M16 4 C9.5 4 5 8 5 13 C5 17.5 8.5 20.5 13 20.5 L15 20.5 L15 29 C15 30.8 16.4 32 18 32 C19.6 32 21 30.8 21 29 L21 12 C21 7.2 19 4 16 4 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Acoustic vent */}
        <ellipse cx="10.5" cy="12.5" rx="2.6" ry="3.4" fill={accent} />
        {/* Stem detail */}
        <line x1="18" y1="22" x2="18" y2="27.5" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span
        className={`text-[9px] font-extrabold leading-none ${
          light ? 'text-white/85' : 'text-purple-700/80'
        }`}
      >
        {side === 'left' ? 'L' : 'R'}
      </span>
    </div>
  );
};

function extractNeteaseSongId(input: string): string | null {
  const s = String(input || '').trim();
  if (!s) return null;
  if (s.startsWith('netease:')) {
    const id = s.slice('netease:'.length).trim();
    return /^\d{4,14}$/.test(id) ? id : null;
  }
  const urlMatch = s.match(/music\.163\.com\/(?:#\/)?song\?(?:[^#\s]*&)?id=(\d{4,14})/i);
  if (urlMatch) return urlMatch[1];
  const shortMatch = s.match(/(?:^|\b)id=(\d{4,14})/i);
  if (shortMatch) return shortMatch[1];
  if (/^\d{5,14}$/.test(s)) return s;
  return null;
}

function getNeteaseLink(track: MusicTrackItem): string {
  const id = track.audioUrl ? extractNeteaseSongId(track.audioUrl) : null;
  if (id) return `https://music.163.com/#/song?id=${id}`;
  const kw = [
    track.title,
    track.artist && track.artist !== '网易云音乐' && track.artist !== '我的私藏曲库'
      ? track.artist
      : '',
  ]
    .filter(Boolean)
    .join(' ');
  return `https://music.163.com/#/search/m/?s=${encodeURIComponent(kw)}`;
}

function formatListenTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MusicApp: React.FC<MusicAppProps> = ({
  timeText,
  tracks,
  activeTrackId,
  isPlaying,
  activeCharacter,
  userPersona,
  engine,
  onBoostMood,
  onBack,
  onSelectTrack,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onAddTrack,
  onDeleteTrack,
}) => {
  const [mode, setMode] = useState<'playlist' | 'together'>('together');
  const [showAdd, setShowAdd] = useState(false);
  const [quickInput, setQuickInput] = useState('');
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [neteaseInput, setNeteaseInput] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [durationLabel, setDurationLabel] = useState('03:30');
  const [uploadNotice, setUploadNotice] = useState('');

  // Listen Together state
  const [listenBg, setListenBg] = useState<SavedListenBg>(() => loadListenBg());
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [listenSec, setListenSec] = useState(0);
  const [heartCount, setHeartCount] = useState(1);
  const [heartPop, setHeartPop] = useState(false);
  const [whisperInput, setWhisperInput] = useState('');
  const [isWhispering, setIsWhispering] = useState(false);
  const [whisperText, setWhisperText] = useState('耳机分你一半，这首慢慢听');
  const bgFileRef = useRef<HTMLInputElement>(null);

  const activeTrack = tracks.find((t) => t.id === activeTrackId) || tracks[0];
  const activeNeteaseId = activeTrack?.audioUrl ? extractNeteaseSongId(activeTrack.audioUrl) : null;

  const charName = activeCharacter?.remark || activeCharacter?.name || 'Load';
  const userName = userPersona?.name || '我';

  // Live listen-together timer
  useEffect(() => {
    if (mode !== 'together') return;
    const id = window.setInterval(() => {
      if (isPlaying) {
        setListenSec((s) => s + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, isPlaying]);

  // Subtle comment refresh on track switch
  useEffect(() => {
    if (!activeTrack) return;
    const notes = [
      `「${activeTrack.title}」的氛围挺舒服的，跟你一起听刚刚好`,
      `蓝牙连好了，这首「${activeTrack.title}」副歌很好听`,
      `安静听完这首「${activeTrack.title}」吧，我在呢`,
      `你挑的「${activeTrack.title}」很不错，别切太快哦`,
    ];
    setWhisperText(notes[Math.abs(activeTrack.title.length) % notes.length]);
  }, [activeTrack?.id]);

  const handleSelectBgPreset = (presetId: string) => {
    const next: SavedListenBg = { presetId, customImage: undefined };
    setListenBg(next);
    saveListenBg(next);
  };

  const handleUploadBgImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 900, 0.84);
      if (compressed) {
        const next: SavedListenBg = { presetId: listenBg.presetId, customImage: compressed };
        setListenBg(next);
        saveListenBg(next);
        setShowBgPicker(false);
        return;
      }
    } catch {
      // fallback below
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const next: SavedListenBg = { presetId: listenBg.presetId, customImage: reader.result };
        setListenBg(next);
        saveListenBg(next);
        setShowBgPicker(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePulseHeart = () => {
    setHeartCount((c) => c + 1);
    setHeartPop(true);
    onBoostMood?.(2);
    window.setTimeout(() => setHeartPop(false), 450);
  };

  const handleSendWhisper = async () => {
    const text = whisperInput.trim();
    if (!text || isWhispering) return;
    setWhisperInput('');
    setIsWhispering(true);
    onBoostMood?.(4);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: `你是「${charName}」，正和「${userName}」戴着蓝牙耳机一起听歌「${
            activeTrack?.title || '这首歌'
          }」（网易云一起听模式）。请用 1 句温柔自然的纯中文短话回应（不超过 28 字，不要句号，严禁表情包和 []{}【】——）。`,
          history: [],
          message: text,
          temperature: 0.85,
          customConfig: engine ? toCustomApiPayload(engine) : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      const clean = cleanStrictSpokenText(String(data?.reply || ''));
      setWhisperText(clean || '嗯，我也在认真听呢，跟你一起听觉得更温柔了');
    } catch {
      setWhisperText('耳机这头声音很清楚，有你一起听感觉真好');
    } finally {
      setIsWhispering(false);
    }
  };

  const handleAudioFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    if (file.size <= 1.8 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setAudioUrl(reader.result);
          setUploadNotice('本地音频已载入（可持久保存）');
        }
      };
      reader.readAsDataURL(file);
    } else {
      const objUrl = URL.createObjectURL(file);
      setAudioUrl(objUrl);
      setUploadNotice('大音频已载入（本次游玩有效）');
    }
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = quickInput.trim();
    if (!raw) return;
    const neId = extractNeteaseSongId(raw);
    const palette = ACCENT_PALETTES[tracks.length % ACCENT_PALETTES.length];
    let parsedTitle = raw;
    let parsedArtist = '网易云音乐';
    if (!neId && raw.includes('-')) {
      const parts = raw
        .split('-')
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length >= 2) {
        parsedTitle = parts[0];
        parsedArtist = parts.slice(1).join(' - ');
      }
    } else if (neId) {
      parsedTitle = `网易云单曲 #${neId}`;
    }

    const fresh: MusicTrackItem = {
      id: `trk_ne_${Date.now()}`,
      title: parsedTitle,
      artist: parsedArtist,
      durationLabel: '网易云',
      accentFrom: palette.from,
      accentTo: palette.to,
      audioUrl: neId ? `netease:${neId}` : undefined,
      isCustom: true,
    };
    onAddTrack(fresh);
    onSelectTrack(fresh.id);
    setQuickInput('');
  };

  const handleCreateTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const palette = ACCENT_PALETTES[tracks.length % ACCENT_PALETTES.length];
    const neId = extractNeteaseSongId(neteaseInput || audioUrl);
    const resolvedAudio = neId ? `netease:${neId}` : audioUrl.trim() || undefined;

    const fresh: MusicTrackItem = {
      id: `trk_custom_${Date.now()}`,
      title: title.trim(),
      artist: artist.trim() || '网易云音乐',
      durationLabel: durationLabel.trim() || '03:30',
      accentFrom: palette.from,
      accentTo: palette.to,
      audioUrl: resolvedAudio,
      isCustom: true,
    };
    onAddTrack(fresh);
    onSelectTrack(fresh.id);
    setTitle('');
    setArtist('');
    setNeteaseInput('');
    setAudioUrl('');
    setUploadNotice('');
    setShowAdd(false);
  };

  const activePreset =
    PRESET_LISTEN_BGS.find((p) => p.id === listenBg.presetId) || PRESET_LISTEN_BGS[0];
  const isLightOnBg = Boolean(listenBg.customImage) || !activePreset.darkText;

  return (
    <div className="flex-1 flex flex-col bg-[#F7F8FA] text-zinc-900 overflow-hidden relative">
      <AppHeader
        timeText={timeText}
        title={mode === 'together' ? '一起听' : '音乐播放器'}
        onBack={onBack}
        tone="dark"
        rightSlot={
          <div className="flex items-center gap-1">
            {mode === 'together' ? (
              <button
                type="button"
                onClick={() => setShowBgPicker((v) => !v)}
                className="min-h-[34px] px-2 flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors"
                title="自定义背景"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>背景</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAdd((v) => !v)}
                className="min-h-[34px] px-2 flex items-center gap-1 text-[11px] font-bold text-zinc-800 hover:bg-zinc-100 rounded-xl transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>加歌</span>
              </button>
            )}
          </div>
        }
      />

      {/* Mode Switch Strip: 一起听 / 歌单 */}
      <div className="shrink-0 bg-white border-b border-zinc-200/80 px-4 py-1.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setMode('together')}
          className={`flex-1 h-8 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
            mode === 'together'
              ? 'bg-[#A78BFA] text-white shadow-2xs'
              : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70'
          }`}
        >
          <Headphones className="w-3.5 h-3.5" />
          <span>一起听</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('playlist')}
          className={`flex-1 h-8 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
            mode === 'playlist'
              ? 'bg-zinc-900 text-white shadow-2xs'
              : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70'
          }`}
        >
          <Music className="w-3.5 h-3.5" />
          <span>歌单 ({tracks.length})</span>
        </button>
      </div>

      {/* ==================== TOGETHER VIEW (网易云一起听风格) ==================== */}
      {mode === 'together' ? (
        <div
          className="relative flex-1 flex flex-col justify-between overflow-hidden"
          style={
            listenBg.customImage
              ? {
                  backgroundImage: `url(${listenBg.customImage})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : { background: activePreset.css }
          }
        >
          {/* Subtle readability veil for custom photos */}
          {listenBg.customImage && (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/38 via-black/25 to-black/55 backdrop-blur-[1.5px]" />
          )}

          {/* Top Paired Avatars + Flanking Bluetooth Earbud Icons */}
          <div className="relative z-10 px-4 pt-4 pb-2 flex flex-col items-center gap-1.5">
            <div className="flex items-center justify-center gap-2.5">
              {/* Left Bluetooth Earbud */}
              <BluetoothEarbudIcon side="left" light={isLightOnBg} />

              {/* User Avatar */}
              <div className="flex flex-col items-center gap-1">
                <div className="p-0.5 rounded-full bg-white/75 shadow-md">
                  <AvatarImg
                    src={userPersona?.avatar}
                    name={userName}
                    sizeClass="w-12 h-12"
                    roundedClass="rounded-full"
                  />
                </div>
                <span
                  className={`text-[10px] font-bold max-w-[54px] truncate ${
                    isLightOnBg ? 'text-white drop-shadow' : 'text-zinc-800'
                  }`}
                >
                  {userName}
                </span>
              </div>

              {/* Sync Pulse & Heart Button between Avatars */}
              <div className="flex flex-col items-center gap-1 px-1">
                <div className="flex items-center gap-1">
                  <span
                    className={`w-4 border-t-2 border-dashed ${
                      isLightOnBg ? 'border-white/70' : 'border-purple-400/80'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handlePulseHeart}
                    aria-label="发送心动"
                    className={`w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-md border transition-transform ${
                      heartPop ? 'scale-125' : 'active:scale-95'
                    } ${
                      isLightOnBg
                        ? 'bg-white/25 border-white/45 text-rose-200'
                        : 'bg-white/80 border-purple-200 text-rose-500'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5 fill-current" />
                  </button>
                  <span
                    className={`w-4 border-t-2 border-dashed ${
                      isLightOnBg ? 'border-white/70' : 'border-purple-400/80'
                    }`}
                  />
                </div>
                <span
                  className={`text-[9.5px] font-mono font-bold tabular-nums ${
                    isLightOnBg ? 'text-white/90 drop-shadow' : 'text-purple-700'
                  }`}
                >
                  {formatListenTimer(listenSec)} · ♥{heartCount}
                </span>
              </div>

              {/* Character Avatar */}
              <div className="flex flex-col items-center gap-1">
                <div className="p-0.5 rounded-full bg-white/75 shadow-md">
                  <AvatarImg
                    src={activeCharacter?.avatar}
                    name={charName}
                    sizeClass="w-12 h-12"
                    roundedClass="rounded-full"
                  />
                </div>
                <span
                  className={`text-[10px] font-bold max-w-[54px] truncate ${
                    isLightOnBg ? 'text-white drop-shadow' : 'text-zinc-800'
                  }`}
                >
                  {charName}
                </span>
              </div>

              {/* Right Bluetooth Earbud */}
              <BluetoothEarbudIcon side="right" light={isLightOnBg} />
            </div>

            <div
              className={`text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full backdrop-blur-md border ${
                isLightOnBg
                  ? 'bg-white/15 border-white/25 text-white/90'
                  : 'bg-white/65 border-purple-200/70 text-purple-700'
              }`}
            >
              {isPlaying ? '蓝牙双耳同步收听中' : '已暂停 · 等待一起播放'}
            </div>
          </div>

          {/* Center Transparent Vinyl Disc (透明唱片) */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-1 min-h-0">
            <div className="relative flex items-center justify-center">
              {/* Minimal Glass Tonearm */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-5 right-3 z-20 origin-top-right transition-transform duration-500"
                style={{
                  transform: isPlaying ? 'rotate(18deg)' : 'rotate(-6deg)',
                }}
              >
                <div className="w-3.5 h-3.5 rounded-full bg-white/85 border border-purple-200 shadow-sm ml-auto" />
                <div className="w-[3px] h-16 bg-gradient-to-b from-white/90 to-white/45 rounded-full ml-auto mr-1.5 -mt-1 rotate-[16deg] origin-top shadow-xs" />
              </div>

              {/* Transparent Acrylic/Glass Vinyl Record */}
              <div
                onClick={onTogglePlay}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onTogglePlay();
                }}
                aria-label={isPlaying ? '暂停播放' : '开始播放'}
                className="relative w-48 h-48 rounded-full cursor-pointer flex items-center justify-center border-[2.5px] border-white/65 backdrop-blur-[6px] shadow-[0_18px_46px_rgba(15,23,42,0.18),inset_0_0_24px_rgba(255,255,255,0.4)]"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.22) 52%, rgba(255,255,255,0.08) 100%)',
                  animation: 'spin 12s linear infinite',
                  animationPlayState: isPlaying ? 'running' : 'paused',
                }}
              >
                {/* Fine translucent vinyl grooves */}
                <div className="pointer-events-none absolute inset-2.5 rounded-full border border-white/35" />
                <div className="pointer-events-none absolute inset-5 rounded-full border border-white/25" />
                <div className="pointer-events-none absolute inset-8 rounded-full border border-white/25" />
                <div className="pointer-events-none absolute inset-11 rounded-full border border-white/20" />
                <div className="pointer-events-none absolute inset-14 rounded-full border border-white/30" />

                {/* Diagonal crystal glass sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    background:
                      'conic-gradient(from 40deg, rgba(255,255,255,0.42) 0deg, transparent 58deg, rgba(255,255,255,0.08) 130deg, rgba(255,255,255,0.36) 205deg, transparent 275deg, rgba(255,255,255,0.42) 360deg)',
                  }}
                />

                {/* Translucent Center Label */}
                <div className="relative z-10 w-18 h-18 rounded-full bg-white/35 backdrop-blur-md border border-white/70 flex items-center justify-center shadow-inner overflow-hidden">
                  {activeCharacter?.avatar ? (
                    <img
                      src={activeCharacter.avatar}
                      alt={activeTrack?.title || '唱片'}
                      className="w-full h-full object-cover opacity-80"
                    />
                  ) : (
                    <Disc3 className="w-9 h-9 text-white/80" />
                  )}
                  {/* Spindle Hole */}
                  <span className="absolute w-3.5 h-3.5 rounded-full bg-white/90 border border-purple-200/80 shadow-inner" />
                </div>
              </div>
            </div>

            {/* Song Title & Artist */}
            {activeTrack && (
              <div className="mt-4 text-center max-w-full space-y-1">
                <div
                  className={`text-[16px] font-extrabold truncate px-3 ${
                    isLightOnBg ? 'text-white drop-shadow' : 'text-zinc-900'
                  }`}
                >
                  {activeTrack.title}
                </div>
                <div
                  className={`text-xs truncate ${
                    isLightOnBg ? 'text-white/80 drop-shadow-xs' : 'text-zinc-600'
                  }`}
                >
                  {activeTrack.artist} · {activeTrack.durationLabel}
                </div>
                <div className="pt-0.5">
                  <a
                    href={getNeteaseLink(activeTrack)}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold backdrop-blur-md border transition-colors ${
                      isLightOnBg
                        ? 'bg-white/20 hover:bg-white/30 border-white/35 text-white'
                        : 'bg-white/80 hover:bg-white border-rose-200 text-[#E60026]'
                    }`}
                  >
                    <Music className="w-3 h-3" />
                    <span>{activeNeteaseId ? '网易云原曲' : '去网易云搜这首'}</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
            )}

            {/* Character Whisper Bubble */}
            <div
              className={`mt-3 max-w-[295px] px-3.5 py-2 rounded-2xl backdrop-blur-md border text-[11.5px] text-center leading-relaxed shadow-xs ${
                isLightOnBg
                  ? 'bg-black/30 border-white/25 text-white'
                  : 'bg-white/80 border-purple-200/80 text-zinc-800'
              }`}
            >
              <span className="font-bold mr-1">{charName}：</span>
              <span>{isWhispering ? '正在听你说…' : whisperText}</span>
            </div>
          </div>

          {/* Bottom Controls + Whisper Input */}
          <div className="relative z-10 px-4 pb-4 pt-2 space-y-3">
            {activeNeteaseId && activeTrack && (
              <div className="w-full rounded-2xl overflow-hidden border border-white/40 bg-white/85 backdrop-blur-md">
                <iframe
                  title={`网易云音乐 - ${activeTrack.title}`}
                  src={`https://music.163.com/outchain/player?type=2&id=${activeNeteaseId}&auto=0&height=66`}
                  className="w-full h-[80px] border-0"
                  allow="autoplay; encrypted-media"
                />
              </div>
            )}

            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                aria-label="上一首"
                onClick={onPrevTrack}
                className={`w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors ${
                  isLightOnBg
                    ? 'bg-white/20 hover:bg-white/30 border-white/35 text-white'
                    : 'bg-white/80 hover:bg-white border-purple-200/80 text-zinc-800'
                }`}
              >
                <SkipBack className="w-4.5 h-4.5" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? '暂停' : '播放'}
                onClick={onTogglePlay}
                className={`w-13 h-13 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 ${
                  isLightOnBg
                    ? 'bg-white text-purple-900 hover:bg-white/90'
                    : 'bg-[#A78BFA] hover:bg-[#8B5CF6] text-white'
                }`}
              >
                {isPlaying ? (
                  <Pause className="w-5.5 h-5.5 fill-current" />
                ) : (
                  <Play className="w-5.5 h-5.5 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                aria-label="下一首"
                onClick={onNextTrack}
                className={`w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors ${
                  isLightOnBg
                    ? 'bg-white/20 hover:bg-white/30 border-white/35 text-white'
                    : 'bg-white/80 hover:bg-white border-purple-200/80 text-zinc-800'
                }`}
              >
                <SkipForward className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={whisperInput}
                onChange={(e) => setWhisperInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleSendWhisper();
                  }
                }}
                placeholder="跟他说句听歌悄悄话…"
                className={`flex-1 h-9 px-3.5 rounded-full text-xs backdrop-blur-md border focus:outline-none ${
                  isLightOnBg
                    ? 'bg-white/20 border-white/35 text-white placeholder:text-white/65'
                    : 'bg-white/85 border-purple-200/80 text-zinc-900 placeholder:text-zinc-400'
                }`}
              />
              <button
                type="button"
                disabled={!whisperInput.trim() || isWhispering}
                onClick={() => void handleSendWhisper()}
                aria-label="发送悄悄话"
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 disabled:opacity-40 transition-colors ${
                  isLightOnBg ? 'bg-white text-purple-900' : 'bg-[#A78BFA] text-white'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Custom Background Picker Sheet */}
          {showBgPicker && (
            <div
              onClick={() => setShowBgPicker(false)}
              className="absolute inset-0 z-30 bg-black/35 backdrop-blur-[2px] flex items-end"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full rounded-t-3xl bg-white border-t border-zinc-200 p-4 space-y-3 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-zinc-900">自定义一起听背景</span>
                  <button type="button" onClick={() => setShowBgPicker(false)}>
                    <X className="w-4 h-4 text-zinc-400" />
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {PRESET_LISTEN_BGS.map((p) => {
                    const active = !listenBg.customImage && listenBg.presetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectBgPreset(p.id)}
                        className="flex flex-col items-center gap-1"
                      >
                        <div
                          className={`w-full h-11 rounded-xl border-2 transition-transform ${
                            active ? 'border-purple-600 scale-105' : 'border-zinc-200'
                          }`}
                          style={{ background: p.css }}
                        />
                        <span className="text-[10px] text-zinc-600 font-medium truncate max-w-full">
                          {p.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => bgFileRef.current?.click()}
                    className="flex-1 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>从相册上传背景图</span>
                  </button>
                  {listenBg.customImage && (
                    <button
                      type="button"
                      onClick={() => handleSelectBgPreset('lavender_mist')}
                      className="h-10 px-3 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>还原</span>
                    </button>
                  )}
                </div>

                <input
                  ref={bgFileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleUploadBgImage(e)}
                  className="hidden"
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ==================== PLAYLIST VIEW (歌单) ==================== */
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 phone-scroll pb-8">
          {/* Quick Free-Input Song Bar linked to NetEase Cloud Music */}
          <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
            <div className="flex-1 min-w-0 h-10 bg-white border border-zinc-200 rounded-2xl px-3 flex items-center gap-2 shadow-xs focus-within:border-rose-400">
              <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder="输入歌名 - 歌手，或网易云歌曲链接/ID…"
                className="flex-1 min-w-0 bg-transparent text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={!quickInput.trim()}
              className="h-10 px-3.5 rounded-2xl bg-[#E60026] hover:bg-[#cc0022] disabled:opacity-40 text-white text-xs font-bold shrink-0 shadow-xs"
            >
              添加
            </button>
          </form>

          {/* Detailed Add Custom Track Form */}
          {showAdd && (
            <form
              onSubmit={handleCreateTrack}
              className="rounded-2xl bg-white border border-zinc-200 p-4 space-y-3 shadow-xs"
            >
              <div className="text-xs font-extrabold text-zinc-900 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-[#E60026]" />
                <span>添加歌曲（支持网易云链接 / 本地音频）</span>
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="歌曲名称（必填）"
                className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  placeholder="歌手 / 备注"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                  placeholder="时长如 03:45"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:outline-none tabular-nums"
                />
              </div>

              <input
                type="text"
                value={neteaseInput}
                onChange={(e) => setNeteaseInput(e.target.value)}
                placeholder="可选：粘贴网易云歌曲链接或歌曲 ID（支持内嵌播放）"
                className="w-full px-3 py-2 text-xs rounded-xl bg-rose-50/50 border border-rose-200 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-rose-400"
              />

              <input
                type="text"
                value={audioUrl}
                onChange={(e) => setAudioUrl(e.target.value)}
                placeholder="可选：音频直链 URL（.mp3）"
                className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
              />

              <label className="w-full h-9 rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-dashed border-zinc-300 text-xs text-zinc-600 flex items-center justify-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadNotice || '或上传本地音频文件 (.mp3/.wav)'}</span>
                <input type="file" accept="audio/*" onChange={handleAudioFile} className="hidden" />
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 h-9 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={!title.trim()}
                  className="flex-1 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-45 text-white text-xs font-bold"
                >
                  加入歌单
                </button>
              </div>
            </form>
          )}

          {/* Playlist */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold text-zinc-500">
                全部曲目（{tracks.length}）
              </span>
              <a
                href="https://music.163.com/"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-semibold text-[#E60026] hover:underline inline-flex items-center gap-0.5"
              >
                <span>打开网易云音乐</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            {tracks.map((trk, idx) => {
              const isCurrent = trk.id === activeTrack?.id;
              const hasNeteaseId = Boolean(trk.audioUrl && extractNeteaseSongId(trk.audioUrl));
              return (
                <div
                  key={trk.id}
                  className={`rounded-2xl border px-3.5 py-2.5 flex items-center gap-2.5 transition-colors shadow-xs ${
                    isCurrent
                      ? 'bg-purple-50/70 border-purple-300'
                      : 'bg-white border-zinc-200 hover:border-zinc-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTrack(trk.id);
                      setMode('together');
                    }}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left"
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                        isCurrent ? 'bg-[#A78BFA] text-white' : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {isCurrent && isPlaying ? '▶' : idx + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-zinc-900 truncate flex items-center gap-1.5">
                        <span className="truncate">{trk.title}</span>
                        {hasNeteaseId && (
                          <span className="px-1.5 py-0.2 rounded bg-rose-100 text-[#E60026] text-[9px] font-bold shrink-0">
                            网易云
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-500 truncate">
                        {trk.artist} · {trk.durationLabel}
                      </div>
                    </div>
                  </button>
                  <a
                    href={getNeteaseLink(trk)}
                    target="_blank"
                    rel="noreferrer"
                    title="在网易云音乐打开"
                    className="min-w-[30px] min-h-[30px] flex items-center justify-center text-zinc-400 hover:text-[#E60026] rounded-lg shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  {tracks.length > 1 && (
                    <button
                      type="button"
                      aria-label="删除曲目"
                      onClick={() => onDeleteTrack(trk.id)}
                      className="min-w-[30px] min-h-[30px] flex items-center justify-center text-zinc-400 hover:text-rose-500 rounded-lg shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
