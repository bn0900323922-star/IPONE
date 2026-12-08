import React from 'react';

export type MoodStage = 'unhappy' | 'calm' | 'clingy';

export interface MoodMeta {
  stage: MoodStage;
  label: '不开心' | '平淡' | '粘人';
  hint: string;
  score: number;
}

const MOOD_STORAGE_KEY = 'xiaoshouji_load_mood_score_v1';

export function loadMoodScore(): number {
  try {
    const raw = localStorage.getItem(MOOD_STORAGE_KEY);
    if (raw !== null) {
      const n = Number(raw);
      if (Number.isFinite(n)) return Math.max(0, Math.min(100, Math.round(n)));
    }
  } catch {
    // ignore
  }
  return 58;
}

export function saveMoodScore(score: number): number {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  try {
    localStorage.setItem(MOOD_STORAGE_KEY, String(clamped));
  } catch {
    // ignore
  }
  return clamped;
}

export function getMoodMeta(score: number): MoodMeta {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  if (s <= 33) {
    return {
      stage: 'unhappy',
      label: '不开心',
      hint: '有点闷闷不乐，快说点好听的哄哄他',
      score: s,
    };
  }
  if (s <= 66) {
    return {
      stage: 'calm',
      label: '平淡',
      hint: '安静待在屏幕里看着你',
      score: s,
    };
  }
  return {
    stage: 'clingy',
    label: '粘人',
    hint: '超想贴着你，随时想和你一起聊天听歌',
    score: s,
  };
}

interface MoodStatusBarProps {
  score: number;
  characterName: string;
  compact?: boolean;
  onSelectPreset?: (nextScore: number) => void;
  onClickCard?: () => void;
}

const STAGES: Array<{ id: MoodStage; label: '不开心' | '平淡' | '粘人'; presetScore: number }> = [
  { id: 'unhappy', label: '不开心', presetScore: 18 },
  { id: 'calm', label: '平淡', presetScore: 52 },
  { id: 'clingy', label: '粘人', presetScore: 86 },
];

export const MoodStatusBar: React.FC<MoodStatusBarProps> = ({
  score,
  characterName,
  compact = false,
  onSelectPreset,
  onClickCard,
}) => {
  const meta = getMoodMeta(score);

  return (
    <div
      onClick={onClickCard}
      role={onClickCard ? 'button' : undefined}
      tabIndex={onClickCard ? 0 : undefined}
      onKeyDown={
        onClickCard
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') onClickCard();
            }
          : undefined
      }
      className={`rounded-2xl bg-white/92 backdrop-blur-md border border-purple-200/80 shadow-[0_2px_10px_rgba(167,139,250,0.12)] ${
        compact ? 'px-3 py-2 space-y-1.5' : 'px-4 py-3 space-y-2'
      } ${onClickCard ? 'cursor-pointer active:scale-[0.99] transition-transform' : ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[#C4B5FD] ring-2 ring-purple-100 shrink-0" />
          <span className={`${compact ? 'text-[11px]' : 'text-xs'} font-bold text-zinc-800 truncate`}>
            {characterName} 的心情
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-2 py-0.5 rounded-full bg-purple-100/90 text-purple-700 text-[10.5px] font-extrabold">
            {meta.label}
          </span>
          <span className="text-[10.5px] font-bold text-purple-500 tabular-nums">
            {meta.score}%
          </span>
        </div>
      </div>

      {/* Soft Lavender Progress Track */}
      <div className="relative h-2.5 w-full rounded-full bg-purple-100/90 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${Math.max(4, meta.score)}%`,
            background: 'linear-gradient(90deg, #E9D5FF 0%, #D8B4FE 48%, #C084FC 100%)',
          }}
        />
        {/* 3-stage subtle tick dividers */}
        <span className="pointer-events-none absolute top-0 bottom-0 left-[33.33%] w-[1px] bg-white/80" />
        <span className="pointer-events-none absolute top-0 bottom-0 left-[66.66%] w-[1px] bg-white/80" />
      </div>

      <div className="flex items-center justify-between text-[10px]">
        {STAGES.map((st) => {
          const active = meta.stage === st.id;
          if (onSelectPreset) {
            return (
              <button
                key={st.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPreset(st.presetScore);
                }}
                className={`px-1.5 py-0.5 rounded-md transition-colors ${
                  active
                    ? 'text-purple-700 font-extrabold bg-purple-50'
                    : 'text-zinc-400 hover:text-purple-600 font-medium'
                }`}
              >
                {st.label}
              </button>
            );
          }
          return (
            <span
              key={st.id}
              className={active ? 'text-purple-700 font-extrabold' : 'text-zinc-400 font-medium'}
            >
              {st.label}
            </span>
          );
        })}
      </div>

      {!compact && (
        <p className="text-[11px] text-zinc-500 leading-snug">{meta.hint}</p>
      )}
    </div>
  );
};
