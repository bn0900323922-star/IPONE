import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ChevronLeft,
  Globe,
  Loader2,
  Plus,
  X,
  History,
  Lock,
  ArrowUpRight,
  Compass,
  BookOpen,
  CloudRain,
  Code2,
  Sparkles,
  Utensils,
  Bookmark,
  BookmarkCheck,
  Dices,
  Timer,
  CalendarHeart,
  RotateCcw,
  Play,
  Pause,
  Home,
  Flame,
  MessageCircle,
  Heart,
  Film,
  Music2,
  Camera,
  Gamepad2,
  Calculator,
} from 'lucide-react';
import { BrowserHistoryItem, EngineConfig } from '../../types';
import { toCustomApiPayload } from '../../utils/apiClient';
import { PhoneStatusBar } from '../PhoneStatusBar';

interface BrowserAppProps {
  timeText: string;
  history: BrowserHistoryItem[];
  engine: EngineConfig;
  onBack: () => void;
  onAddHistoryItem: (item: BrowserHistoryItem) => void;
}

const BOOKMARKS_STORAGE_KEY = 'load_browser_bookmarks_v1';

function getBucketLabel(ts: number): string {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 24 * 60 * 60 * 1000;
  if (ts >= todayStart) return '今天';
  if (ts >= todayStart - dayMs) return '昨天';
  if (ts >= todayStart - dayMs * 2) return '前天';
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

function formatClockOnly(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const QUICK_SITES = [
  { label: '空盒子Wiki', query: '乙游空盒子 左见 林创 角色设定与结局攻略', icon: Gamepad2, color: 'bg-rose-50 text-rose-600 border-rose-100' },
  { label: '深夜食谱', query: '深夜一人食热牛奶肉桂与关东煮做法', icon: Utensils, color: 'bg-amber-50 text-amber-600 border-amber-100' },
  { label: '胶片影评', query: '九十年代文艺旧电影推荐与经典台词', icon: Film, color: 'bg-indigo-50 text-indigo-600 border-indigo-100' },
  { label: '摄影暗房', query: '黑白胶片冲洗与雨夜人像构图技巧', icon: Camera, color: 'bg-zinc-100 text-zinc-700 border-zinc-200' },
  { label: '听歌歌单', query: '雨天晚风适合循环的网易云小众日系歌单', icon: Music2, color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  { label: '气象天文', query: '城市夜景薄雾形成条件与近期流星雨观测', icon: CloudRain, color: 'bg-sky-50 text-sky-600 border-sky-100' },
  { label: '校园怪谈', query: '雨夜校园图书馆与旧钟楼的温柔传说', icon: BookOpen, color: 'bg-violet-50 text-violet-600 border-violet-100' },
  { label: '恋爱心理', query: '高冷嘴硬的人偷偷在意你时的七个小动作', icon: Heart, color: 'bg-pink-50 text-pink-600 border-pink-100' },
];

const EXPLORE_CHANNELS = [
  { cat: '全部', tag: '空盒子攻略', title: '《空盒子》左见 & 林创全好感分歧点整理', query: '乙游空盒子 左见 林创 角色好感度选项与隐藏剧情', desc: '双线隐藏糖点、短信触发时机与HE条件' },
  { cat: '全部', tag: '深夜食堂', title: '热牛奶加肉桂失眠配方', query: '热牛奶加肉桂失眠配方', desc: '微甜不腻的睡前温饮做法与比例' },
  { cat: '生活', tag: '摄影胶片', title: '黑白胶片冲洗与颗粒控制', query: '黑白胶片冲洗与颗粒控制', desc: '暗房显影温度与银盐质感笔记' },
  { cat: '故事', tag: '校园漫游', title: '雨夜校园图书馆与钟楼传说', query: '雨夜校园图书馆熄灯时间与旧钟楼故事', desc: '听雨看书的安静角落攻略' },
  { cat: '生活', tag: '生活手作', title: '苹果切兔耳与便当摆盘技巧', query: '苹果切兔耳摆盘技巧', desc: '三分钟学会的可爱果盘细节' },
  { cat: '文艺', tag: '旧片清单', title: '适合两人窝在沙发看的旧电影', query: '适合雨天窝在沙发一起看的文艺旧电影推荐', desc: '九十年代胶片色调与温柔配乐清单' },
  { cat: '百科', tag: '气象百科', title: '城市夜景薄雾形成条件观测', query: '城市夜景薄雾形成条件与天文观测', desc: '夜空透明度与流星雨观测窗口' },
  { cat: '文艺', tag: '情感专栏', title: '为什么越克制的人吃醋越安静？', query: '表面冷静克制的人吃醋时会有什么细微表现', desc: '从回消息速度到转移话题的心理拆解' },
  { cat: '故事', tag: '乙游杂谈', title: '如果《空盒子》角色走进现实聊天室', query: '乙游空盒子 左见和林创如果发微信会是什么语气', desc: '玩家热议：谁会秒回、谁会已读半天憋一句' },
  { cat: '生活', tag: '居家氛围', title: '低饱和白色系房间改造清单', query: '日式低饱和白色系卧室灯光与香薰布置', desc: '暖白台灯、棉麻窗帘与木质香调搭配' },
];

interface ForumPost {
  id: string;
  board: string;
  title: string;
  author: string;
  time: string;
  likes: number;
  replies: number;
  hot?: boolean;
  body: string;
  comments: Array<{ user: string; text: string; time: string }>;
}

const BUILTIN_FORUM_POSTS: ForumPost[] = [
  {
    id: 'fp_1',
    board: '空盒子讨论区',
    title: '【热议】左见和林创到底谁更让人上头？二刷完我直接裂开',
    author: '雨夜吃关东煮',
    time: '12分钟前',
    likes: 342,
    replies: 86,
    hot: true,
    body: '一周目冲着左见去的，结果被他那种看似冷淡却偷偷记下所有细节的反差狠狠拿捏；二周目走林创线，又觉得他的直球和温柔太犯规了……姐妹们你们平时最喜欢哪个名场面？',
    comments: [
      { user: '胶片发霉了', text: '雨天走廊那段左见的眼神戏我循环看了十遍，真的救命！', time: '8分钟前' },
      { user: '荔枝海盐气泡', text: '小孩子才做选择，不过林创在天台递外套那句台词我记到现在。', time: '5分钟前' },
      { user: '凌晨两点半', text: '顺便说一句，黄昏房间的背景光影绝美，截图当壁纸超有氛围感。', time: '2分钟前' },
    ],
  },
  {
    id: 'fp_2',
    board: '恋爱吐槽树洞',
    title: '对象嘴上说着“随便你”，结果五分钟后默默把东西买好了',
    author: '今天也在当甜妹',
    time: '38分钟前',
    likes: 219,
    replies: 47,
    hot: true,
    body: '刚才随口说了一句想喝热抹茶，他面无表情回了句“这么晚喝不怕睡不着”，我以为没戏了。结果十分钟不到直接发来一张收据截图，还备注“少糖去冰”。这种嘴硬心软的人到底怎么治啊！',
    comments: [
      { user: '猫薄荷批发商', text: '别治了，直接夸他两句看他耳朵红不红哈哈哈', time: '25分钟前' },
      { user: '不喝美式', text: '标准口嫌体正直，下次拍一拍他头试试看反应。', time: '14分钟前' },
    ],
  },
  {
    id: 'fp_3',
    board: '深夜便利店测评',
    title: '实测五款秋冬热饮：肉桂热牛奶居然比焦糖拿铁更助眠',
    author: '失眠观察员',
    time: '2小时前',
    likes: 158,
    replies: 29,
    body: '这周连续熬夜到两点，把楼下便利店能买到的热饮全试了一遍。第一名给自制微糖肉桂牛奶（记得加一小撮海盐），第二名是热玉米浓汤，喝完胃里暖呼呼的，手机放一边十分钟就能困。',
    comments: [
      { user: '萝卜要煮烂', text: '关东煮的汤配饭团才是深夜永远的神！', time: '1小时前' },
      { user: '星屑收藏家', text: '码住了，今晚就试试加海盐的版本。', time: '40分钟前' },
    ],
  },
  {
    id: 'fp_4',
    board: '手作与小铺交流',
    title: '新手开个人闲置小铺三天出两单，分享拍照与回消息小心得',
    author: '雾岛小店主',
    time: '4小时前',
    likes: 94,
    replies: 18,
    body: '1. 尽量在靠窗自然光下拍，纯白或浅灰桌面最干净；2. 规格和尺寸写清楚，买家来问有没有现货时及时回复，成交率高很多；3. 发货记得核对收件信息，附上电子收据特别容易拿五星好评～',
    comments: [
      { user: '二手相机控', text: '太实用了！刚上架了一件小物件，蹲一个有缘买家。', time: '2小时前' },
    ],
  },
];

const DAILY_FORTUNES = [
  { level: '大吉', text: '今天适合把藏在心里的话说出口，对方比你想象的更期待。', lucky: '热拿铁 · 浅米白' },
  { level: '中吉', text: '小小的撒娇会带来意想不到的偏爱，别总是自己憋着。', lucky: '雨声歌单 · 淡金色' },
  { level: '小吉', text: '慢一点也没关系，傍晚时分会有让你嘴角上扬的小消息。', lucky: '草莓蛋糕 · 雾蓝色' },
  { level: '上上签', text: '心有灵犀的一天，你刚想发消息，TA 可能正点开你的聊天框。', lucky: '晚风散步 · 樱花粉' },
];

const DECISION_PRESETS = [
  '草莓奶油小蛋糕',
  '冰镇海盐荔枝汽水',
  '热焦糖布丁',
  '抹茶红豆千层',
  '现烤可颂配热拿铁',
  '深夜关东煮萝卜',
];

export const BrowserApp: React.FC<BrowserAppProps> = ({
  timeText,
  history,
  engine,
  onBack,
  onAddHistoryItem,
}) => {
  const [openTabIds, setOpenTabIds] = useState<string[]>(() =>
    history.slice(0, 4).map((item) => item.id)
  );
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'reader' | 'tabs' | 'history'>('reader');
  const [homeTab, setHomeTab] = useState<'explore' | 'forum' | 'bookmarks' | 'tools'>('explore');
  const [exploreCat, setExploreCat] = useState<string>('全部');
  const [activeForumPost, setActiveForumPost] = useState<ForumPost | null>(null);
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});
  const [fortuneIdx, setFortuneIdx] = useState(() => new Date().getDate() % DAILY_FORTUNES.length);
  const [searchInput, setSearchInput] = useState('');
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [bookmarkIds, setBookmarkIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarkIds));
    } catch {
      // ignore
    }
  }, [bookmarkIds]);

  // Mini Tool 1: Decision Spinner
  const [customOptionsInput, setCustomOptionsInput] = useState(DECISION_PRESETS.join('、'));
  const [spinningChoice, setSpinningChoice] = useState(false);
  const [chosenResult, setChosenResult] = useState<string | null>(null);

  // Mini Tool 2: Countdown Day Calculator
  const [targetDateStr, setTargetDateStr] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  });
  const [countdownLabel, setCountdownLabel] = useState('下次见面的日子');

  // Mini Tool 3: Focus Pomodoro Timer
  const [focusSecLeft, setFocusSecLeft] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

  // Mini Tool 4: Quick AA Bill Split
  const [splitTotal, setSplitTotal] = useState('168');
  const [splitPeople, setSplitPeople] = useState('2');

  useEffect(() => {
    if (!focusRunning) return;
    const tid = window.setInterval(() => {
      setFocusSecLeft((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(tid);
  }, [focusRunning]);

  const openTabs = useMemo(
    () =>
      openTabIds
        .map((id) => history.find((item) => item.id === id))
        .filter((item): item is BrowserHistoryItem => Boolean(item)),
    [openTabIds, history]
  );

  const activeTab = useMemo(
    () => (activeTabId ? history.find((item) => item.id === activeTabId) || null : null),
    [activeTabId, history]
  );

  const bookmarkedItems = useMemo(
    () => history.filter((item) => bookmarkIds.includes(item.id)),
    [history, bookmarkIds]
  );

  const filteredChannels = useMemo(
    () =>
      exploreCat === '全部'
        ? EXPLORE_CHANNELS
        : EXPLORE_CHANNELS.filter((c) => c.cat === exploreCat || c.tag.includes(exploreCat)),
    [exploreCat]
  );

  const groupedHistory = useMemo(() => {
    const sorted = [...history].sort((a, b) => b.visitedAt - a.visitedAt);
    const map = new Map<string, BrowserHistoryItem[]>();
    for (const item of sorted) {
      const label = getBucketLabel(item.visitedAt);
      const bucket = map.get(label) || [];
      bucket.push(item);
      map.set(label, bucket);
    }
    return Array.from(map.entries());
  }, [history]);

  const toggleBookmark = (itemId: string) => {
    setBookmarkIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [itemId, ...prev]
    );
  };

  const openItemAsTab = (itemId: string) => {
    setOpenTabIds((prev) => (prev.includes(itemId) ? prev : [itemId, ...prev]));
    setActiveTabId(itemId);
    setActiveForumPost(null);
    setViewMode('reader');
    setErrorMsg('');
  };

  const closeTab = (itemId: string) => {
    const remaining = openTabIds.filter((id) => id !== itemId);
    setOpenTabIds(remaining);
    if (activeTabId === itemId) {
      setActiveTabId(remaining[0] || null);
    }
  };

  const visitQuery = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q || loadingSearch) return;
    setLoadingSearch(true);
    setErrorMsg('');
    setActiveForumPost(null);
    try {
      const res = await fetch('/api/browser-visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          customConfig: toCustomApiPayload(engine),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '访问页面失败');
      const newItem: BrowserHistoryItem = {
        id: `bh_${Date.now()}`,
        title: data.title || `${q} - 搜索结果`,
        domain: data.domain || 'search.local',
        category: data.category || '百科',
        visitedAt: Date.now(),
        durationLabel: '1m20s',
        summary: data.summary || '',
        content: data.content || '',
      };
      onAddHistoryItem(newItem);
      setOpenTabIds((prev) => [newItem.id, ...prev]);
      setActiveTabId(newItem.id);
      setViewMode('reader');
      setSearchInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '加载网页失败，请重试');
    } finally {
      setLoadingSearch(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    visitQuery(searchInput);
  };

  const renderCategoryIcon = (category: string) => {
    if (category.includes('气象')) return <CloudRain className="w-4 h-4 text-sky-500" />;
    if (category.includes('料理')) return <Utensils className="w-4 h-4 text-amber-500" />;
    if (category.includes('技术')) return <Code2 className="w-4 h-4 text-indigo-500" />;
    if (category.includes('手工')) return <Sparkles className="w-4 h-4 text-violet-500" />;
    if (category.includes('校园')) return <Compass className="w-4 h-4 text-emerald-500" />;
    return <BookOpen className="w-4 h-4 text-zinc-500" />;
  };

  const handleSpinDecision = () => {
    if (spinningChoice) return;
    const pool = customOptionsInput
      .split(/[、,，\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (pool.length === 0) return;
    setSpinningChoice(true);
    let ticks = 0;
    const iv = window.setInterval(() => {
      setChosenResult(pool[Math.floor(Math.random() * pool.length)]);
      ticks++;
      if (ticks >= 12) {
        window.clearInterval(iv);
        setSpinningChoice(false);
      }
    }, 85);
  };

  const countdownDays = useMemo(() => {
    const today = new Date();
    const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const [y, m, d] = targetDateStr.split('-').map(Number);
    const t1 = new Date(y || today.getFullYear(), (m || 1) - 1, d || 1).getTime();
    return Math.round((t1 - t0) / 86400000);
  }, [targetDateStr]);

  const perPersonAmount = useMemo(() => {
    const t = Math.max(0, parseFloat(splitTotal) || 0);
    const p = Math.max(1, parseInt(splitPeople, 10) || 1);
    return (t / p).toFixed(2);
  }, [splitTotal, splitPeople]);

  /* -------------------- 2-Column Mobile Tab Switcher View -------------------- */
  if (viewMode === 'tabs') {
    return (
      <div className="flex-1 flex flex-col bg-[#F7F8FA] text-zinc-900 overflow-hidden">
        <div className="bg-white border-b border-zinc-200 shrink-0">
          <PhoneStatusBar timeText={timeText} tone="dark" />
          <div className="h-[50px] px-2 flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              className="min-w-[44px] min-h-[44px] px-2 flex items-center gap-0.5 text-sm font-bold text-zinc-700 hover:bg-zinc-100 rounded-xl whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>桌面</span>
            </button>
            <h1 className="text-[15px] font-extrabold text-zinc-900 whitespace-nowrap">
              标签页 ({openTabs.length})
            </h1>
            <button
              type="button"
              onClick={() => setViewMode('history')}
              className="min-w-[44px] min-h-[44px] px-2.5 flex items-center gap-1 text-xs font-bold text-zinc-700 hover:bg-zinc-100 rounded-xl whitespace-nowrap shrink-0"
            >
              <History className="w-4 h-4" />
              <span>足迹</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3.5 phone-scroll">
          {openTabs.length === 0 ? (
            <div className="bg-white rounded-3xl border border-zinc-200 p-8 text-center space-y-3 mt-4 shadow-xs">
              <Globe className="w-8 h-8 text-zinc-300 mx-auto" />
              <div className="text-sm font-bold text-zinc-900">暂无打开的标签页</div>
              <p className="text-xs text-zinc-400">
                点击下方新建标签页搜索或使用小工具，也可以从历史足迹重新打开
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTabId(null);
                  setViewMode('reader');
                }}
                className="px-4 py-2 rounded-full bg-zinc-900 text-white text-xs font-extrabold whitespace-nowrap"
              >
                新建标签页
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {openTabs.map((tab) => {
                const isActive = tab.id === activeTabId;
                return (
                  <div
                    key={tab.id}
                    onClick={() => {
                      setActiveTabId(tab.id);
                      setActiveForumPost(null);
                      setViewMode('reader');
                    }}
                    className={`group rounded-2xl bg-white overflow-hidden cursor-pointer flex flex-col justify-between shadow-xs transition-all active:scale-[0.98] ${
                      isActive
                        ? 'ring-2 ring-zinc-900 border border-zinc-900'
                        : 'border border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <div className="px-2.5 py-2 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {renderCategoryIcon(tab.category)}
                        <span className="text-[11px] font-semibold text-zinc-500 truncate font-mono">
                          {tab.domain}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label={`关闭标签 ${tab.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          closeTab(tab.id);
                        }}
                        className="w-6 h-6 rounded-full hover:bg-zinc-200 text-zinc-400 flex items-center justify-center shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <h3 className="text-xs font-bold text-zinc-900 leading-snug line-clamp-2">
                          {tab.title}
                        </h3>
                        <p className="text-[11px] text-zinc-500 leading-relaxed line-clamp-3">
                          {tab.summary}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-zinc-100 text-[10px] text-zinc-400 tabular-nums truncate">
                        {formatClockOnly(tab.visitedAt)} · {tab.category}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="h-[56px] px-3 bg-white border-t border-zinc-200 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTabId(null);
              setActiveForumPost(null);
              setViewMode('reader');
            }}
            className="min-h-[44px] px-3 rounded-xl hover:bg-zinc-100 text-xs font-bold text-zinc-700 flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>新建标签</span>
          </button>

          {openTabs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setOpenTabIds([]);
                setActiveTabId(null);
              }}
              className="min-h-[44px] px-3 rounded-xl hover:bg-rose-50 text-xs font-bold text-rose-500 whitespace-nowrap shrink-0"
            >
              全部关闭
            </button>
          )}

          <button
            type="button"
            onClick={() => setViewMode('reader')}
            className="min-h-[40px] px-4 rounded-full bg-zinc-900 text-white text-xs font-extrabold whitespace-nowrap shrink-0"
          >
            完成
          </button>
        </div>
      </div>
    );
  }

  /* -------------------- Timestamped History Drawer View -------------------- */
  if (viewMode === 'history') {
    return (
      <div className="flex-1 flex flex-col bg-[#F7F8FA] text-zinc-900 overflow-hidden">
        <div className="bg-white border-b border-zinc-200 shrink-0">
          <PhoneStatusBar timeText={timeText} tone="dark" />
          <div className="h-[50px] px-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewMode('tabs')}
              className="min-w-[44px] min-h-[44px] px-2 flex items-center gap-0.5 text-sm font-bold text-zinc-700 hover:bg-zinc-100 rounded-xl whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>标签页</span>
            </button>
            <h1 className="text-[15px] font-extrabold text-zinc-900 whitespace-nowrap">
              历史足迹 ({history.length})
            </h1>
            <button
              type="button"
              onClick={() => setViewMode('reader')}
              className="min-w-[44px] min-h-[44px] px-2.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100 rounded-xl whitespace-nowrap shrink-0"
            >
              返回浏览
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-4 phone-scroll pb-6">
          {groupedHistory.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center text-xs text-zinc-400">
              还没有浏览记录
            </div>
          ) : (
            groupedHistory.map(([dayLabel, items]) => (
              <section key={dayLabel} className="space-y-1.5">
                <div className="px-1 text-xs font-bold text-zinc-400">
                  {dayLabel} · {items.length} 条记录
                </div>
                <div className="bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-100 overflow-hidden shadow-xs">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openItemAsTab(item.id)}
                      className="w-full p-3.5 flex items-center gap-3 text-left hover:bg-zinc-50 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-xl bg-zinc-50 border border-zinc-200 flex items-center justify-center shrink-0">
                        {renderCategoryIcon(item.category)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-bold text-zinc-900 truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5 tabular-nums truncate">
                          {formatClockOnly(item.visitedAt)} · {item.domain} · {item.category}
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-zinc-300 shrink-0" />
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    );
  }

  const isBookmarked = activeTab ? bookmarkIds.includes(activeTab.id) : false;
  const currentFortune = DAILY_FORTUNES[fortuneIdx];

  return (
    <div className="flex-1 flex flex-col bg-[#F7F8FA] text-zinc-900 overflow-hidden">
      {/* Crisp White Browser Chrome */}
      <div className="bg-white border-b border-zinc-200 shrink-0">
        <PhoneStatusBar timeText={timeText} tone="dark" />
        <div className="h-[50px] px-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={
              activeForumPost
                ? () => setActiveForumPost(null)
                : activeTab
                ? () => setActiveTabId(null)
                : onBack
            }
            className="min-w-[44px] min-h-[44px] px-2 flex items-center gap-0.5 text-sm font-bold text-zinc-700 hover:bg-zinc-100 rounded-xl whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>{activeForumPost || activeTab ? '首页' : '桌面'}</span>
          </button>

          <div className="min-w-0 flex items-center justify-center gap-1.5 text-xs text-zinc-500 font-mono truncate">
            {activeForumPost ? (
              <span className="font-sans font-bold text-zinc-900 truncate">
                {activeForumPost.board}
              </span>
            ) : activeTab ? (
              <>
                <Lock className="w-3 h-3 text-emerald-500 shrink-0" />
                <span className="truncate">{activeTab.domain}</span>
              </>
            ) : (
              <span className="font-sans font-extrabold text-zinc-900">浏览器 · 探索空间</span>
            )}
          </div>

          <div className="flex items-center shrink-0">
            {activeTab && !activeForumPost && (
              <button
                type="button"
                aria-label="收藏网页"
                onClick={() => toggleBookmark(activeTab.id)}
                className="w-9 h-9 flex items-center justify-center text-zinc-600 hover:bg-zinc-100 rounded-xl"
              >
                {isBookmarked ? (
                  <BookmarkCheck className="w-4 h-4 text-amber-500" />
                ) : (
                  <Bookmark className="w-4 h-4" />
                )}
              </button>
            )}
            <button
              type="button"
              aria-label="打开历史足迹"
              onClick={() => setViewMode('history')}
              className="w-9 h-9 flex items-center justify-center text-zinc-600 hover:bg-zinc-100 rounded-xl shrink-0"
            >
              <History className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Reader / Forum Post / Rich Start Page */}
      <div className="flex-1 overflow-y-auto px-3 py-3 phone-scroll">
        {errorMsg && (
          <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-600">
            {errorMsg}
          </div>
        )}

        {activeForumPost ? (
          <div className="space-y-3 pb-4">
            <article className="bg-white border border-zinc-200 rounded-3xl p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 font-bold border border-rose-100">
                  {activeForumPost.board}
                </span>
                <span>{activeForumPost.time}</span>
              </div>
              <h2 className="text-[16px] font-extrabold text-zinc-900 leading-snug">
                {activeForumPost.title}
              </h2>
              <div className="text-[11px] font-semibold text-zinc-500">
                楼主：{activeForumPost.author}
              </div>
              <p className="text-[13.5px] text-zinc-700 leading-relaxed whitespace-pre-wrap">
                {activeForumPost.body}
              </p>
              <div className="pt-2 border-t border-zinc-100 flex items-center gap-4 text-xs text-zinc-500">
                <button
                  type="button"
                  onClick={() =>
                    setLikedPostIds((prev) => ({
                      ...prev,
                      [activeForumPost.id]: !prev[activeForumPost.id],
                    }))
                  }
                  className={`flex items-center gap-1 font-bold ${
                    likedPostIds[activeForumPost.id] ? 'text-rose-500' : 'text-zinc-500'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      likedPostIds[activeForumPost.id] ? 'fill-rose-500' : ''
                    }`}
                  />
                  <span>
                    {activeForumPost.likes + (likedPostIds[activeForumPost.id] ? 1 : 0)}
                  </span>
                </button>
                <span className="flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5" />
                  {activeForumPost.replies} 回复
                </span>
              </div>
            </article>

            <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-3 shadow-xs">
              <div className="text-xs font-extrabold text-zinc-800">
                热门评论 ({activeForumPost.comments.length})
              </div>
              <div className="divide-y divide-zinc-100">
                {activeForumPost.comments.map((c, i) => (
                  <div key={i} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-zinc-800">{c.user}</span>
                      <span className="text-zinc-400">{c.time}</span>
                    </div>
                    <p className="text-xs text-zinc-600 leading-relaxed">{c.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : activeTab ? (
          <div className="space-y-4 pb-4">
            <article className="bg-white border border-zinc-200 rounded-3xl p-5 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs text-zinc-400 tabular-nums">
                {renderCategoryIcon(activeTab.category)}
                <span className="font-semibold text-zinc-600">{activeTab.category}</span>
                <span>·</span>
                <span>{formatClockOnly(activeTab.visitedAt)}</span>
                <span>·</span>
                <span>停留 {activeTab.durationLabel}</span>
              </div>

              <h2 className="text-lg font-extrabold text-zinc-900 leading-snug text-balance">
                {activeTab.title}
              </h2>

              <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3.5 text-xs text-zinc-600 leading-relaxed">
                {activeTab.summary}
              </div>

              <p className="text-[14px] text-zinc-800 leading-relaxed whitespace-pre-wrap">
                {activeTab.content}
              </p>
            </article>

            <div className="bg-white border border-zinc-200 rounded-2xl p-3.5 space-y-2.5 shadow-xs">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-zinc-700">顺手再看一页</span>
                <button
                  type="button"
                  onClick={() => setViewMode('tabs')}
                  className="text-zinc-500 hover:text-zinc-900 font-bold whitespace-nowrap"
                >
                  管理全部标签 ({openTabs.length})
                </button>
              </div>
              <div className="divide-y divide-zinc-100">
                {history
                  .filter((item) => item.id !== activeTab.id)
                  .slice(0, 3)
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openItemAsTab(item.id)}
                      className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:opacity-80"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-zinc-900 truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                          {item.domain} · {formatClockOnly(item.visitedAt)}
                        </div>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
                    </button>
                  ))}
              </div>
            </div>
          </div>
        ) : (
          /* Rich White Start Page: Explore | Forum | Bookmarks | Mini-Tools */
          <div className="space-y-3.5 pb-4">
            {/* Hero Daily Fortune + Quick Search Strip */}
            <div className="bg-white border border-zinc-200 rounded-3xl p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10.5px] font-extrabold">
                    今日签 · {currentFortune.level}
                  </span>
                  <span className="text-[10.5px] text-zinc-400">{currentFortune.lucky}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFortuneIdx((i) => (i + 1) % DAILY_FORTUNES.length)}
                  className="text-[11px] font-bold text-zinc-500 hover:text-zinc-900"
                >
                  换一签
                </button>
              </div>
              <p className="text-xs text-zinc-700 leading-relaxed font-medium">
                {currentFortune.text}
              </p>

              {/* 8 Quick Site Shortcuts */}
              <div className="grid grid-cols-4 gap-2 pt-1">
                {QUICK_SITES.map((site) => {
                  const Icon = site.icon;
                  return (
                    <button
                      key={site.label}
                      type="button"
                      disabled={loadingSearch}
                      onClick={() => visitQuery(site.query)}
                      className="flex flex-col items-center gap-1.5 py-2 rounded-2xl hover:bg-zinc-50 transition-colors"
                    >
                      <span
                        className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${site.color}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-[10.5px] font-semibold text-zinc-700 truncate max-w-full">
                        {site.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4-Section Segmented Switcher */}
            <div className="grid grid-cols-4 gap-1 bg-white p-1 rounded-2xl border border-zinc-200 shadow-xs">
              {[
                { id: 'explore' as const, label: '探索' },
                { id: 'forum' as const, label: '热搜帖' },
                { id: 'bookmarks' as const, label: `书签(${bookmarkedItems.length})` },
                { id: 'tools' as const, label: '工具箱' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setHomeTab(t.id)}
                  className={`h-8 rounded-xl text-[11.5px] font-bold transition-colors ${
                    homeTab === t.id
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {homeTab === 'explore' && (
              <>
                <div className="bg-white border border-zinc-200 rounded-3xl p-4 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-zinc-900">
                      <Compass className="w-4 h-4 text-zinc-700" />
                      <h2 className="text-sm font-extrabold">精选专题与攻略</h2>
                    </div>
                    <div className="flex items-center gap-1 overflow-x-auto">
                      {['全部', '生活', '故事', '文艺', '百科'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setExploreCat(c)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            exploreCat === c
                              ? 'bg-zinc-900 text-white'
                              : 'bg-zinc-100 text-zinc-500'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {filteredChannels.map((ch) => (
                      <button
                        key={ch.title}
                        type="button"
                        disabled={loadingSearch}
                        onClick={() => visitQuery(ch.query)}
                        className="p-3 rounded-2xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200/80 text-left space-y-1 transition-colors"
                      >
                        <span className="inline-block px-1.5 py-0.5 rounded bg-white border border-zinc-200 text-[9.5px] font-bold text-zinc-500">
                          {ch.tag}
                        </span>
                        <div className="text-xs font-bold text-zinc-900 leading-snug line-clamp-2">
                          {ch.title}
                        </div>
                        <div className="text-[10.5px] text-zinc-400 line-clamp-1">{ch.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {history.length > 0 && (
                  <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-2 shadow-xs">
                    <div className="text-xs font-bold text-zinc-500">最近常看</div>
                    <div className="divide-y divide-zinc-100">
                      {history.slice(0, 4).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openItemAsTab(item.id)}
                          className="w-full py-2.5 flex items-center justify-between gap-2 text-left"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-zinc-900 truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate">
                              {item.domain} · {formatClockOnly(item.visitedAt)}
                            </div>
                          </div>
                          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {homeTab === 'forum' && (
              <div className="space-y-2.5">
                {BUILTIN_FORUM_POSTS.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => setActiveForumPost(post)}
                    className="w-full bg-white border border-zinc-200 rounded-2xl p-4 text-left space-y-2 shadow-xs hover:border-zinc-300 transition-colors"
                  >
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="flex items-center gap-1 font-bold text-zinc-600">
                        {post.hot && <Flame className="w-3 h-3 text-rose-500" />}
                        {post.board}
                      </span>
                      <span className="text-zinc-400">{post.time}</span>
                    </div>
                    <div className="text-[13.5px] font-extrabold text-zinc-900 leading-snug">
                      {post.title}
                    </div>
                    <p className="text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                      {post.body}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1">
                      <span>@{post.author}</span>
                      <span className="flex items-center gap-3 tabular-nums">
                        <span className="flex items-center gap-0.5">
                          <Heart className="w-3 h-3" /> {post.likes}
                        </span>
                        <span className="flex items-center gap-0.5">
                          <MessageCircle className="w-3 h-3" /> {post.replies}
                        </span>
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {homeTab === 'bookmarks' && (
              <div className="bg-white border border-zinc-200 rounded-3xl p-4 space-y-3 shadow-xs">
                <div className="flex items-center gap-2 text-zinc-900">
                  <BookmarkCheck className="w-5 h-5 text-amber-500" />
                  <h2 className="text-base font-extrabold">我的网页书签</h2>
                </div>
                {bookmarkedItems.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-6 text-center">
                    暂无收藏的网页，打开任意文章点击右上角书签即可加入收藏。
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {bookmarkedItems.map((item) => (
                      <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openItemAsTab(item.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="text-xs font-bold text-zinc-900 truncate">{item.title}</div>
                          <div className="text-[10.5px] text-zinc-400 truncate">
                            {item.domain} · {item.category}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBookmark(item.id)}
                          className="p-1.5 text-zinc-400 hover:text-rose-500 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {homeTab === 'tools' && (
              <div className="space-y-3">
                {/* Mini Tool 1: Decision Picker */}
                <div className="bg-white border border-zinc-200 rounded-3xl p-4 space-y-3 shadow-xs">
                  <div className="flex items-center gap-2 text-zinc-900">
                    <Dices className="w-4 h-4 text-rose-500" />
                    <h3 className="text-sm font-extrabold">帮我做决定抽签器</h3>
                  </div>
                  <textarea
                    rows={2}
                    value={customOptionsInput}
                    onChange={(e) => setCustomOptionsInput(e.target.value)}
                    placeholder="用顿号或逗号隔开可选项…"
                    className="w-full rounded-2xl bg-zinc-50 border border-zinc-200 p-2.5 text-xs text-zinc-800 focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-extrabold text-amber-800 truncate">
                      {chosenResult ? `选中：${chosenResult}` : '点击右侧按钮帮你选'}
                    </div>
                    <button
                      type="button"
                      onClick={handleSpinDecision}
                      className="h-9 px-4 rounded-xl bg-zinc-900 text-white text-xs font-extrabold shrink-0"
                    >
                      {spinningChoice ? '抽签中…' : '抽一个'}
                    </button>
                  </div>
                </div>

                {/* Mini Tool 2: Countdown Calculator */}
                <div className="bg-white border border-zinc-200 rounded-3xl p-4 space-y-2.5 shadow-xs">
                  <div className="flex items-center gap-2 text-zinc-900">
                    <CalendarHeart className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-extrabold">纪念日 / 倒数日计算</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={countdownLabel}
                      onChange={(e) => setCountdownLabel(e.target.value)}
                      className="h-9 px-3 rounded-xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-900 focus:outline-none"
                    />
                    <input
                      type="date"
                      value={targetDateStr}
                      onChange={(e) => setTargetDateStr(e.target.value)}
                      className="h-9 px-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-900 tabular-nums focus:outline-none"
                    />
                  </div>
                  <div className="rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2 text-xs text-zinc-600 flex items-center justify-between">
                    <span className="truncate">{countdownLabel || '目标日期'}</span>
                    <span className="font-extrabold text-zinc-900 tabular-nums shrink-0">
                      {countdownDays === 0
                        ? '就是今天！'
                        : countdownDays > 0
                        ? `还有 ${countdownDays} 天`
                        : `已过去 ${Math.abs(countdownDays)} 天`}
                    </span>
                  </div>
                </div>

                {/* Mini Tool 3: Focus Timer */}
                <div className="bg-white border border-zinc-200 rounded-3xl p-4 flex items-center justify-between gap-3 shadow-xs">
                  <div>
                    <div className="flex items-center gap-1.5 text-zinc-900">
                      <Timer className="w-4 h-4 text-sky-500" />
                      <h3 className="text-sm font-extrabold">专注倒计时</h3>
                    </div>
                    <div className="text-2xl font-extrabold text-zinc-900 tabular-nums mt-1">
                      {String(Math.floor(focusSecLeft / 60)).padStart(2, '0')}:
                      {String(focusSecLeft % 60).padStart(2, '0')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFocusRunning((v) => !v)}
                      className="w-10 h-10 rounded-2xl bg-zinc-900 text-white flex items-center justify-center"
                    >
                      {focusRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFocusRunning(false);
                        setFocusSecLeft(25 * 60);
                      }}
                      className="w-10 h-10 rounded-2xl bg-zinc-100 border border-zinc-200 text-zinc-700 flex items-center justify-center"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Mini Tool 4: Quick AA Split Calculator */}
                <div className="bg-white border border-zinc-200 rounded-3xl p-4 space-y-2.5 shadow-xs">
                  <div className="flex items-center gap-2 text-zinc-900">
                    <Calculator className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-sm font-extrabold">聚餐 AA 分账计算</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={splitTotal}
                      onChange={(e) => setSplitTotal(e.target.value)}
                      placeholder="总金额"
                      className="h-9 px-3 rounded-xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-900 tabular-nums focus:outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      value={splitPeople}
                      onChange={(e) => setSplitPeople(e.target.value)}
                      placeholder="人数"
                      className="h-9 px-3 rounded-xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-900 tabular-nums focus:outline-none"
                    />
                  </div>
                  <div className="rounded-xl bg-indigo-50 border border-indigo-100 px-3 py-2 text-xs text-indigo-900 flex items-center justify-between">
                    <span>人均应付</span>
                    <span className="font-extrabold tabular-nums">¥{perPersonAmount}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom White Browser Toolbar */}
      <div className="bg-white border-t border-zinc-200 px-2.5 py-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="回到浏览器首页"
            onClick={() => {
              setActiveTabId(null);
              setActiveForumPost(null);
            }}
            className="w-10 h-10 rounded-xl hover:bg-zinc-100 text-zinc-600 flex items-center justify-center shrink-0"
          >
            <Home className="w-4 h-4" />
          </button>

          <form onSubmit={handleSearchSubmit} className="flex-1 min-w-0">
            <div className="h-10 flex items-center gap-2 bg-zinc-100 rounded-full px-3 border border-zinc-200 focus-within:border-zinc-400 focus-within:bg-white transition-colors">
              <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="搜索话题、攻略或输入任何问题…"
                className="flex-1 min-w-0 bg-transparent text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
              />
              {loadingSearch ? (
                <Loader2 className="w-3.5 h-3.5 text-zinc-500 animate-spin shrink-0" />
              ) : (
                searchInput.trim() && (
                  <button
                    type="submit"
                    className="text-[11px] font-extrabold text-zinc-900 whitespace-nowrap shrink-0"
                  >
                    前往
                  </button>
                )
              )}
            </div>
          </form>

          <button
            type="button"
            aria-label="新建标签页"
            onClick={() => {
              setActiveTabId(null);
              setActiveForumPost(null);
            }}
            className="w-10 h-10 rounded-xl hover:bg-zinc-100 text-zinc-600 flex items-center justify-center shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label={`打开标签切换视图，当前 ${openTabs.length} 个标签`}
            onClick={() => setViewMode('tabs')}
            className="w-10 h-10 rounded-xl hover:bg-zinc-100 text-zinc-700 flex items-center justify-center shrink-0"
          >
            <span className="w-[22px] h-[22px] rounded-[6px] border-[1.75px] border-zinc-600 text-[11px] font-extrabold tabular-nums flex items-center justify-center leading-none">
              {openTabs.length}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
