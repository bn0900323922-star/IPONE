import React, { useEffect, useState } from 'react';
import {
  Lock,
  Unlock,
  Clock,
  User,
  MessageCircle,
  ShieldCheck,
  ArrowRight,
  Plus,
  Trash2,
  Copy,
  Check,
  Smartphone,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AppLockInfo, CharacterCard, PhoneAppId } from '../../types';
import { AppHeader } from '../AppHeader';
import { MoodStatusBar } from '../MoodStatusBar';
import { RealPhoneAppLock } from '../RealAppCoaxModal';

interface LockedAppsAppProps {
  timeText: string;
  lockedApps: Partial<Record<PhoneAppId, AppLockInfo>>;
  appLabels: Partial<Record<PhoneAppId, string>>;
  activeCharacter: CharacterCard;
  moodScore: number;
  onChangeMoodScore: (next: number) => void;
  realAppLocks: RealPhoneAppLock[];
  onToggleRealAppLock: (appId: string, lock: boolean, reason?: string) => void;
  onAddRealApp: (appName: string) => void;
  onDeleteRealApp: (appId: string) => void;
  onOpenRealAppCoax: (app: RealPhoneAppLock) => void;
  onBack: () => void;
  onGoWechatUnlock: (appId: PhoneAppId) => void;
  onAttemptDirectUnlock: (appId: PhoneAppId) => void;
}

function formatClockTime(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatRemaining(unlockAt: number, nowMs: number): string {
  const diff = Math.max(0, unlockAt - nowMs);
  const totalSec = Math.ceil(diff / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const RANDOM_LOCK_REASONS = [
  (name: string) => `先别刷「${name}」了，说两句好听的话哄哄我再让你开`,
  (name: string) => `「${name}」暂时归我保管，什么时候把我哄开心就什么时候解锁`,
  (name: string) => `有点吃醋你总看「${name}」，夸我两句我就放行`,
  (name: string) => `我现在想让你只看着我，把「${name}」锁一会儿，乖乖来哄我`,
];

export const LockedAppsApp: React.FC<LockedAppsAppProps> = ({
  timeText,
  lockedApps,
  appLabels,
  activeCharacter,
  moodScore,
  onChangeMoodScore,
  realAppLocks,
  onToggleRealAppLock,
  onAddRealApp,
  onDeleteRealApp,
  onOpenRealAppCoax,
  onBack,
  onGoWechatUnlock,
  onAttemptDirectUnlock,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [tab, setTab] = useState<'real' | 'virtual'>('real');
  const [customAppName, setCustomAppName] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const displayName = activeCharacter.remark || activeCharacter.name;
  const virtualEntries = (
    Object.entries(lockedApps) as Array<[PhoneAppId, AppLockInfo | undefined]>
  ).filter((pair): pair is [PhoneAppId, AppLockInfo] => Boolean(pair[1] && pair[1].unlockAt > nowMs));

  const lockedRealCount = realAppLocks.filter((a) => a.locked).length;

  const getShortcutUrl = (appName: string) => {
    const base = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
    return `${base}?lock_app=${encodeURIComponent(appName)}`;
  };

  const handleCopyUrl = async (app: RealPhoneAppLock) => {
    const url = getShortcutUrl(app.appName);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(app.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(app.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const handleRandomLockReal = () => {
    const unlocked = realAppLocks.filter((a) => !a.locked);
    if (unlocked.length === 0) return;
    const picked = unlocked[Math.floor(Math.random() * unlocked.length)];
    const reasonFn = RANDOM_LOCK_REASONS[Math.floor(Math.random() * RANDOM_LOCK_REASONS.length)];
    onToggleRealAppLock(picked.id, true, reasonFn(picked.appName));
    onChangeMoodScore(Math.max(12, moodScore - 16));
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customAppName.trim();
    if (!trimmed) return;
    onAddRealApp(trimmed);
    setCustomAppName('');
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F7F8FA] text-zinc-900 overflow-hidden">
      <AppHeader timeText={timeText} title="APP锁" onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 phone-scroll pb-6">
        <div className="rounded-2xl bg-white border border-zinc-200 py-2.5 px-3.5 text-center text-sm font-bold text-zinc-900">
          快哄哄TA吧
        </div>

        {/* Soft Lavender Mood Status Bar (不开心 / 平淡 / 粘人) */}
        <MoodStatusBar
          score={moodScore}
          characterName={displayName}
          onSelectPreset={(presetScore) => onChangeMoodScore(presetScore)}
        />

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white border border-zinc-200">
          <button
            type="button"
            onClick={() => setTab('real')}
            className={`h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'real'
                ? 'bg-[#A78BFA] text-white shadow-2xs'
                : 'text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>手机 App{lockedRealCount > 0 ? ` (${lockedRealCount})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('virtual')}
            className={`h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'virtual'
                ? 'bg-zinc-900 text-white shadow-2xs'
                : 'text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>小手机锁{virtualEntries.length > 0 ? ` (${virtualEntries.length})` : ''}</span>
          </button>
        </div>

        {tab === 'real' ? (
          <div className="space-y-3">
            {/* iPhone / Android Shortcut Automation Guide */}
            <div className="rounded-2xl bg-purple-50/70 border border-purple-200/80 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-left text-[11.5px] font-bold text-purple-800"
              >
                <span>联动真实手机 App（iPhone 快捷指令教程）</span>
                {showGuide ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
              </button>
              {showGuide && (
                <div className="px-3.5 pb-3 text-[11px] text-purple-900/85 space-y-1.5 leading-relaxed border-t border-purple-200/60 pt-2">
                  <p>网页受系统权限限制无法直接拦截手机软件，配合快捷指令即可实现真机弹窗锁定：</p>
                  <p>1. 点击下方任意 App 右侧「复制链接」</p>
                  <p>2. 打开 iPhone「快捷指令」→「自动化」→「+」→ 选「App」并勾选该软件（选“立即运行”）</p>
                  <p>3. 添加操作「打开 URL」并粘贴链接，之后每次打开该软件都会直接跳出 {displayName} 的哄人开锁页</p>
                </div>
              )}
            </div>

            {/* Add Custom Real App + Random Lock */}
            <form onSubmit={handleAddCustom} className="flex items-center gap-1.5">
              <input
                type="text"
                value={customAppName}
                onChange={(e) => setCustomAppName(e.target.value)}
                placeholder="添加手机上的 App 名称（如 微信 / 原神）"
                className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-white border border-zinc-200 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-purple-400"
              />
              <button
                type="submit"
                disabled={!customAppName.trim()}
                className="h-9 px-3 rounded-xl bg-zinc-900 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>添加</span>
              </button>
            </form>

            <button
              type="button"
              onClick={handleRandomLockReal}
              className="w-full h-9 rounded-xl bg-white hover:bg-purple-50 border border-purple-200 text-purple-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>让 {displayName} 随机锁我一个 App</span>
            </button>

            {/* Real Phone App List */}
            <div className="space-y-2">
              {realAppLocks.map((app) => (
                <div
                  key={app.id}
                  className={`rounded-2xl bg-white border p-3 transition-colors shadow-[0_1px_4px_rgba(0,0,0,0.02)] ${
                    app.locked ? 'border-purple-300 bg-purple-50/25' : 'border-zinc-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 border ${
                          app.locked
                            ? 'bg-purple-100 text-purple-700 border-purple-200'
                            : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                        }`}
                      >
                        {app.iconText}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-extrabold text-zinc-900 truncate flex items-center gap-1.5">
                          <span className="truncate">{app.appName}</span>
                          {app.locked && (
                            <span className="px-1.5 py-0.5 rounded-md bg-purple-100 text-purple-700 text-[9.5px] font-bold shrink-0">
                              已锁定
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] text-zinc-500 truncate mt-0.5">
                          {app.locked ? '需说好听话哄他开锁' : '当前可正常打开'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        title="复制快捷指令联动网址"
                        onClick={() => void handleCopyUrl(app)}
                        className="h-8 px-2 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-[10.5px] font-semibold text-zinc-600 inline-flex items-center gap-1"
                      >
                        {copiedId === app.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-600">已复制</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>链接</span>
                          </>
                        )}
                      </button>

                      {app.locked ? (
                        <button
                          type="button"
                          onClick={() => onOpenRealAppCoax(app)}
                          className="h-8 px-2.5 rounded-lg bg-[#A78BFA] hover:bg-[#8B5CF6] text-white text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Unlock className="w-3 h-3" />
                          <span>哄他开锁</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const fn =
                              RANDOM_LOCK_REASONS[
                                Math.floor(Math.random() * RANDOM_LOCK_REASONS.length)
                              ];
                            onToggleRealAppLock(app.id, true, fn(app.appName));
                          }}
                          className="h-8 px-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Lock className="w-3 h-3" />
                          <span>上锁</span>
                        </button>
                      )}

                      {!app.id.startsWith('real_') && (
                        <button
                          type="button"
                          aria-label="删除"
                          onClick={() => onDeleteRealApp(app.id)}
                          className="w-7 h-8 flex items-center justify-center text-zinc-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : virtualEntries.length === 0 ? (
          <div className="rounded-2xl bg-white border border-zinc-200 py-12 px-5 flex flex-col items-center justify-center text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-zinc-100 text-zinc-500 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="text-sm font-extrabold text-zinc-900">当前没有被锁住的小手机软件</div>
            <p className="text-xs text-zinc-500">
              所有日常软件均处于可访问状态
            </p>
          </div>
        ) : (
          virtualEntries.map(([appId, info]) => {
            const label =
              appLabels[appId] ||
              (appId === 'forum' ? '秘密基地' : appId === 'location' ? '位置' : appId);
            const lockerName = info.lockedByName || activeCharacter.name;
            const remainStr = formatRemaining(info.unlockAt, nowMs);
            const unlockTimeStr = formatClockTime(info.unlockAt);
            const lockedTimeStr = formatClockTime(info.lockedAt);

            return (
              <div
                key={appId}
                className="rounded-2xl bg-white border border-zinc-200 p-4 space-y-3 shadow-[0_2px_8px_rgba(0,0,0,0.03)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center shrink-0">
                      <Lock className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-purple-700 truncate">
                        「{label}」已上锁
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-500 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3" />
                          锁定人：{lockerName}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold tabular-nums shrink-0">
                    剩 {remainStr}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-50 border border-zinc-200/80 p-2.5 text-[11px]">
                  <div className="space-y-0.5">
                    <div className="text-zinc-500">上锁时长</div>
                    <div className="font-bold text-zinc-900 flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3 text-zinc-400" />
                      <span>
                        {info.durationMin} 分钟（{lockedTimeStr} 起）
                      </span>
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-zinc-500">预计自动解除</div>
                    <div className="font-bold text-zinc-900 tabular-nums">今日 {unlockTimeStr}</div>
                  </div>
                </div>

                {info.reason && (
                  <p className="text-xs text-zinc-700 bg-zinc-50 rounded-xl px-3 py-2 border border-zinc-200/80 leading-relaxed">
                    “{info.reason}”
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onAttemptDirectUnlock(appId)}
                    className="h-10 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-xs font-bold text-purple-800"
                  >
                    去哄哄TA吧
                  </button>
                  <button
                    type="button"
                    onClick={() => onGoWechatUnlock(appId)}
                    className="h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-extrabold flex items-center justify-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>去微信哄TA</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
