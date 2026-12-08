export interface LoadCheckinPhoto {
  key: string;
  label: string;
  sceneAliases: string[];
  imageUrl: string;
  defaultCaption: string;
  locationTag: string;
}

/**
 * Freshly regenerated unique check-in POV & scene snapshots under 《Empty Box：空盒子》 aesthetic.
 * Zero duplicate URLs across the catalog.
 */
export const LOAD_CHECKIN_PHOTOS: LoadCheckinPhoto[] = [
  {
    key: 'pov_apples',
    label: '客厅切苹果',
    sceneAliases: ['客厅', '苹果', '小兔苹果', '居家', '茶几', '水果', '点心', '家里'],
    imageUrl: '/src/assets/images/load_checkin_apples_new_1796730932085.jpg',
    defaultCaption: '刚把切好的小兔苹果端到客厅木桌上，顺手拍给你看看，记得吃点东西。',
    locationTag: '公寓客厅木桌 · 窗帘旁',
  },
  {
    key: 'pov_desk',
    label: '书桌暖灯整理',
    sceneAliases: ['书房', '书桌', '学习', '工作', '笔记', '台灯', '钢笔', '耳机', '卧室'],
    imageUrl: '/src/assets/images/load_checkin_desk_new_1796730934167.jpg',
    defaultCaption: '坐在房间书桌前写完了今天的笔记，窗外天快黑了，开着台灯先拍一张。',
    locationTag: '卧室书桌 · 傍晚台灯下',
  },
  {
    key: 'pov_rain_umbrella',
    label: '雨天撑伞出门',
    sceneAliases: ['下雨', '雨伞', '出门', '街道', '淋雨', '买东西', '路边', '街角', '傍晚', '黄昏', '回家'],
    imageUrl: '/src/assets/images/load_checkin_rain_new_1796730933068.jpg',
    defaultCaption: '撑伞走在巷子里办了点事，雨滴落得挺密的，办完就马上回去。',
    locationTag: '雨暮住宅巷 · 透明伞下',
  },
  {
    key: 'pov_selfie_hand',
    label: '窗边随手自拍',
    sceneAliases: ['自拍', '看看你', '脸', '照片', '样子', '想看你', '窗边'],
    imageUrl: '/src/assets/images/load_checkin_selfie_new_1796730935050.jpg',
    defaultCaption: '不是问我在干嘛么？刚站到窗帘边按了一张，现在老实看着我了吗。',
    locationTag: '公寓客厅窗边 · 随手自拍',
  },
  {
    key: 'pov_night_tea',
    label: '睡前泡热茶',
    sceneAliases: ['睡前', '床头', '热茶', '晚安', '睡觉', '夜里', '熬夜', '喝水', '安静'],
    imageUrl: '/src/assets/images/load_checkin_tea_new_1796730937090.jpg',
    defaultCaption: '夜里在房间泡了一杯热茶，窗外邻居家的灯都快熄了，你也早点睡。',
    locationTag: '静夜卧室 · 暖灯热茶',
  },
  {
    key: 'pov_rooftop_corridor',
    label: '天台走廊歇息',
    sceneAliases: ['天台', '走廊', '保温杯', '学校', '放学', '散步', '教学楼', '阴天'],
    imageUrl: '/src/assets/images/load_checkin_rooftop_new_1796730937708.jpg',
    defaultCaption: '刚路过天台外的玻璃走廊歇了口气，外头雾蒙蒙的，随手拍给你看。',
    locationTag: '天台玻璃走廊 · 窗台边',
  },
  {
    key: 'checkin_cake',
    label: '甜品店小蛋糕',
    sceneAliases: ['蛋糕', '甜品', '下午茶', '草莓', '吃甜食'],
    imageUrl: '/src/assets/images/emptybox_checkin_cake_1796631041428.jpg',
    defaultCaption: '路过甜品店顺手买了块小蛋糕，先拍给你馋一下，留着等你一起吃。',
    locationTag: '街角甜品店 · 靠窗位',
  },
  {
    key: 'checkin_camera',
    label: '随身胶片机',
    sceneAliases: ['相机', '胶片', '拍照', '摄影', '记录'],
    imageUrl: '/src/assets/images/emptybox_checkin_camera_1796631041122.jpg',
    defaultCaption: '把胶片机擦干净装了新卷，下一卷打算多拍点和你有关的日常。',
    locationTag: '公寓桌角 · 胶片机',
  },
  {
    key: 'checkin_cat',
    label: '偶遇小猫',
    sceneAliases: ['猫', '小猫', '流浪猫', '宠物', '可爱'],
    imageUrl: '/src/assets/images/emptybox_checkin_cat_1796631040757.jpg',
    defaultCaption: '回去路上碰到一只蹲在墙边打盹的小猫，第一反应就是拍给你看。',
    locationTag: '小区转角 · 矮墙边',
  },
  {
    key: 'checkin_sky',
    label: '抬头看天空',
    sceneAliases: ['天空', '云', '天气', '晚霞', '风'],
    imageUrl: '/src/assets/images/emptybox_checkin_sky_1796631041346.jpg',
    defaultCaption: '刚抬头觉得今天的云色挺好看，顺手按了一张发给你。',
    locationTag: '户外步行道 · 晴云下',
  },
];

/**
 * Resolves a check-in photo based on scene query while strictly excluding previously sent photo keys
 * until the full catalog has been rotated through.
 */
export function resolveLoadCheckinPhoto(
  query: string,
  alreadySentKeys: string[] = []
): LoadCheckinPhoto {
  const unused = LOAD_CHECKIN_PHOTOS.filter((p) => !alreadySentKeys.includes(p.key));
  const pool = unused.length > 0 ? unused : LOAD_CHECKIN_PHOTOS;

  const q = query.trim().toLowerCase();
  if (q) {
    const exact = pool.find(
      (p) => p.label.toLowerCase() === q || p.key.toLowerCase() === q
    );
    if (exact) return exact;

    const fuzzy = pool.find(
      (p) =>
        p.label.toLowerCase().includes(q) ||
        q.includes(p.label.toLowerCase()) ||
        p.sceneAliases.some((alias) => q.includes(alias))
    );
    if (fuzzy) return fuzzy;
  }

  // Time-aware pick within unused pool
  const hour = new Date().getHours();
  if (hour >= 22 || hour < 6) {
    const nightPick = pool.find((p) => ['pov_night_tea', 'pov_desk'].includes(p.key));
    if (nightPick) return nightPick;
  }
  if (hour >= 17 && hour < 21) {
    const eveningPick = pool.find((p) =>
      ['pov_rain_umbrella', 'pov_desk', 'checkin_sky'].includes(p.key)
    );
    if (eveningPick) return eveningPick;
  }

  return pool[Math.floor(Math.random() * pool.length)];
}
