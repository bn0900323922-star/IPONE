import React, { useEffect, useRef, useState } from 'react';
import { Lock, Unlock, Send, X, Sparkles } from 'lucide-react';
import {
  CharacterCard,
  ChatMessage,
  EngineConfig,
  MemoryItem,
  UserPersona,
  WorldbookEntry,
} from '../types';
import { buildRoleplayPrompt, cleanStrictSpokenText } from '../utils/promptBuilder';
import { toCustomApiPayload } from '../utils/apiClient';
import { playWechatSendChime } from '../utils/sound';
import { AvatarImg } from './AvatarImg';
import { getMoodMeta, MoodStatusBar } from './MoodStatusBar';

export interface RealPhoneAppLock {
  id: string;
  appName: string;
  iconText: string;
  locked: boolean;
  reason: string;
  lockedAt: number;
}

const REAL_APP_LOCKS_KEY = 'xiaoshouji_real_app_locks_v1';

export const DEFAULT_REAL_PHONE_APPS: Array<{ id: string; appName: string; iconText: string }> = [
  { id: 'real_douyin', appName: '抖音', iconText: '抖' },
  { id: 'real_xhs', appName: '小红书', iconText: '红' },
  { id: 'real_ig', appName: 'Instagram', iconText: 'IG' },
  { id: 'real_line', appName: 'LINE', iconText: 'L' },
  { id: 'real_yt', appName: 'YouTube', iconText: 'YT' },
  { id: 'real_threads', appName: 'Threads', iconText: '@' },
  { id: 'real_bili', appName: 'B站', iconText: 'B' },
  { id: 'real_taobao', appName: '淘宝', iconText: '淘' },
];

export function loadRealAppLocks(): RealPhoneAppLock[] {
  try {
    const raw = localStorage.getItem(REAL_APP_LOCKS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_REAL_PHONE_APPS.map((a) => ({
    ...a,
    locked: false,
    reason: '',
    lockedAt: 0,
  }));
}

export function saveRealAppLocks(list: RealPhoneAppLock[]) {
  try {
    localStorage.setItem(REAL_APP_LOCKS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

interface RealAppCoaxModalProps {
  appName: string;
  reason?: string;
  activeCharacter: CharacterCard;
  userPersona: UserPersona;
  worldbook: WorldbookEntry[];
  memories: MemoryItem[];
  messages: ChatMessage[];
  engine: EngineConfig;
  moodScore: number;
  onChangeMoodScore: (next: number) => void;
  onUnlocked: () => void;
  onClose: () => void;
}

interface CoaxTurn {
  id: string;
  sender: 'user' | 'character';
  text: string;
}

const SWEET_KEYWORDS =
  /(喜欢|爱你|最爱|想你|抱抱|亲亲|乖|对不起|别生气|消消气|哄哄|陪你|最好|可爱|帅|温柔|听你的|心疼|宝贝|只看你|贴贴|撒娇|求求|好不好|最喜欢)/;

const QUICK_SWEET_LINES = [
  '别生气嘛，我最喜欢你了，给我开锁好不好',
  '好啦只看你一会儿，过来抱抱消消气',
  'Load最好了，别锁着我嘛，待会儿陪你聊天',
];

export const RealAppCoaxModal: React.FC<RealAppCoaxModalProps> = ({
  appName,
  reason,
  activeCharacter,
  userPersona,
  worldbook,
  memories,
  messages,
  engine,
  moodScore,
  onChangeMoodScore,
  onUnlocked,
  onClose,
}) => {
  const displayName = activeCharacter.remark || activeCharacter.name;
  const initialLine =
    reason?.trim() ||
    `「${appName}」先被我锁起来了 想打开的话，说几句好听的话把我哄开心再说`;

  const [latestCharReply, setLatestCharReply] = useState(initialLine);
  const [turns, setTurns] = useState<CoaxTurn[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [sweetCount, setSweetCount] = useState(0);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns.length, latestCharReply]);

  const moodMeta = getMoodMeta(moodScore);

  const handleSend = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isSending || isUnlocked) return;

    playWechatSendChime();
    setInput('');
    const userTurn: CoaxTurn = { id: `cu_${Date.now()}`, sender: 'user', text };
    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setIsSending(true);

    const isSweet = SWEET_KEYWORDS.test(text) || text.length >= 10;
    const nextSweet = isSweet ? sweetCount + 1 : sweetCount;
    setSweetCount(nextSweet);

    // Gentle immediate mood boost on sweet words
    const moodGain = isSweet ? 14 : 4;
    const boostedMood = Math.min(100, moodScore + moodGain);
    onChangeMoodScore(boostedMood);

    const controller = new AbortController();
    const tid = window.setTimeout(() => controller.abort(), 16000);

    try {
      const assembled = buildRoleplayPrompt(
        activeCharacter,
        userPersona,
        worldbook,
        memories,
        messages,
        engine,
        text,
        { strictDialogueOnly: true, disableBilingualFormat: true }
      );

      const coaxInstruction = [
        assembled.systemInstruction,
        `【当前情境 · 手机真实 App 锁屏哄人开锁】`,
        `你现在正把用户手机里的「${appName}」锁住了，界面中间上方是你的头像和回复气泡，用户正在说好听的话哄你开锁。`,
        `你当前心情值：${boostedMood}/100（${getMoodMeta(boostedMood).label}），用户已经诚恳哄了 ${nextSweet} 轮。`,
        `规则：`,
        `1. 只用 1~2 句自然活人感纯中文口语回复（不要加句号在每句尾，严禁出现表情包、emoji 或 []{}【】——，唯一允许的隐藏标记是句尾的 [解锁]）。`,
        `2. 如果用户态度温柔嘴甜、夸你撒娇，或者已经认真哄了 2 轮以上且心情不错，就嘴角藏不住笑意地原谅他，同意帮他开锁，并在回复末尾加上 [解锁]。`,
        `3. 如果用户还在敷衍、顶嘴或者你觉得诚意还差一点，就小傲娇/粘人地要他再说一句更好听的，不要加 [解锁]。`,
      ].join('\n');

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: coaxInstruction,
          history: [
            ...assembled.historyPayload.slice(-4),
            ...nextTurns.map((t) => ({
              role: t.sender === 'character' ? 'model' : 'user',
              text: t.text,
            })),
          ],
          message: text,
          temperature: 0.85,
          customConfig: toCustomApiPayload(engine),
        }),
      });
      const data = await res.json().catch(() => ({}));
      const rawReply = String(data?.reply || '');
      const modelApproved = /\[解锁\]/.test(rawReply);
      const cleaned = cleanStrictSpokenText(rawReply.replace(/\[解锁\]/g, ''));

      const shouldUnlock = modelApproved || (nextSweet >= 3 && boostedMood >= 62);
      const finalReply =
        cleaned ||
        (shouldUnlock
          ? `好啦好啦，看你这么会哄人的份上，「${appName}」给你解开就是了`
          : `就这句呀？诚意还差一点点，再多夸我两句试试`);

      setLatestCharReply(finalReply);
      setTurns((prev) => [...prev, { id: `cc_${Date.now()}`, sender: 'character', text: finalReply }]);

      if (shouldUnlock) {
        onChangeMoodScore(Math.max(boostedMood, 72));
        setIsUnlocked(true);
        onUnlocked();
      }
    } catch {
      const shouldUnlock = nextSweet >= 2 && isSweet;
      const fallback = shouldUnlock
        ? `算了，听你这么说我也气不起来了，「${appName}」帮你开锁，记得别玩太久`
        : isSweet
        ? `嗯……这句话还算顺耳，不过我想再听一句更好听的才开锁`
        : `态度不够认真哦，好好说句好听话哄我嘛`;
      setLatestCharReply(fallback);
      setTurns((prev) => [...prev, { id: `cc_${Date.now()}`, sender: 'character', text: fallback }]);
      if (shouldUnlock) {
        onChangeMoodScore(Math.max(boostedMood, 70));
        setIsUnlocked(true);
        onUnlocked();
      }
    } finally {
      window.clearTimeout(tid);
      setIsSending(false);
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-gradient-to-b from-[#F5F3FF] via-white to-[#FAF8FF] text-zinc-900 overflow-hidden">
      {/* Top Bar */}
      <div className="shrink-0 px-4 pt-10 pb-2 flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-purple-200/80 shadow-2xs text-[11px] font-bold text-purple-700">
          {isUnlocked ? (
            <Unlock className="w-3.5 h-3.5 text-emerald-500" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-purple-500" />
          )}
          <span>{isUnlocked ? `「${appName}」已开锁` : `已锁定 · ${appName}`}</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="w-8 h-8 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-zinc-900 shadow-2xs"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Upper-Center Character Avatar + Live Reply Bubble */}
      <div className="flex-1 flex flex-col items-center px-5 pt-5 pb-3 overflow-y-auto phone-scroll">
        <div className="relative flex flex-col items-center">
          <div
            className={`relative p-1 rounded-full transition-all duration-500 ${
              isUnlocked
                ? 'bg-gradient-to-tr from-emerald-300 to-purple-300 scale-105'
                : 'bg-gradient-to-tr from-[#E9D5FF] via-[#C4B5FD] to-[#A78BFA]'
            } shadow-[0_10px_30px_rgba(167,139,250,0.35)]`}
          >
            <AvatarImg
              src={activeCharacter.avatar}
              name={displayName}
              sizeClass="w-24 h-24"
              roundedClass="rounded-full border-[3px] border-white"
            />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-extrabold whitespace-nowrap shadow-sm">
              {isUnlocked ? '开心啦' : moodMeta.label}
            </span>
          </div>

          <div className="mt-3 text-sm font-extrabold text-zinc-900">{displayName}</div>

          {/* Floating Speech Reply Bubble directly below his avatar */}
          <div className="relative mt-3 w-full max-w-[300px] rounded-2xl bg-white border border-purple-200/90 px-4 py-3 text-center shadow-[0_8px_24px_rgba(139,92,246,0.1)]">
            <span
              aria-hidden="true"
              className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-white border-l border-t border-purple-200/90"
            />
            <p className="relative z-10 text-[13px] leading-relaxed font-medium text-zinc-800 whitespace-pre-wrap break-words">
              {isSending ? '正在听你说话…' : latestCharReply}
            </p>
          </div>
        </div>

        {/* Soft Lavender Mood Progress Bar */}
        <div className="w-full max-w-[310px] mt-5">
          <MoodStatusBar score={moodScore} characterName={displayName} compact />
        </div>

        {/* Recent Coax History */}
        {turns.length > 0 && (
          <div className="w-full max-w-[310px] mt-4 space-y-2 pb-2">
            {turns.slice(-6).map((t) => (
              <div
                key={t.id}
                className={`flex ${t.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3 py-1.5 rounded-2xl text-[12px] leading-relaxed ${
                    t.sender === 'user'
                      ? 'bg-[#C4B5FD]/35 text-purple-950 border border-purple-200/70 rounded-br-sm'
                      : 'bg-white text-zinc-700 border border-zinc-200/80 rounded-bl-sm'
                  }`}
                >
                  {t.text}
                </div>
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        )}

        {isUnlocked && (
          <div className="mt-4 w-full max-w-[310px] rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-emerald-700 font-extrabold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>「{appName}」已经解锁啦</span>
            </div>
            <p className="text-[11.5px] text-emerald-700/85">
              现在可以切回手机桌面放心使用「{appName}」了
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full h-10 rounded-xl bg-zinc-900 text-white text-xs font-bold"
            >
              知道了，返回
            </button>
          </div>
        )}
      </div>

      {/* Bottom Sweet-Talk Input Bar */}
      {!isUnlocked && (
        <div className="shrink-0 bg-white/95 border-t border-purple-100 px-3 pt-2 pb-4 space-y-2">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {QUICK_SWEET_LINES.map((line) => (
              <button
                key={line}
                type="button"
                disabled={isSending}
                onClick={() => void handleSend(line)}
                className="px-2.5 py-1 rounded-full bg-purple-50 hover:bg-purple-100 border border-purple-200/70 text-[10.5px] font-medium text-purple-700 whitespace-nowrap shrink-0 disabled:opacity-40"
              >
                {line}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSend(input);
                }
              }}
              placeholder="说点好听的话哄哄他…"
              className="flex-1 h-10 px-3.5 rounded-2xl bg-purple-50/60 border border-purple-200/80 text-[13px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-purple-400 focus:bg-white"
            />
            <button
              type="button"
              disabled={!input.trim() || isSending}
              onClick={() => void handleSend(input)}
              aria-label="发送"
              className="w-10 h-10 rounded-2xl bg-[#A78BFA] hover:bg-[#8B5CF6] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors shadow-xs"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
