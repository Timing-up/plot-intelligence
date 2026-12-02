export interface CountdownParts {
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalHours: number;
}

export function getCountdownParts(isoUtc: string, nowMs: number = Date.now()): CountdownParts {
  const target = Date.parse(isoUtc);
  const diff = target - nowMs;
  if (Number.isNaN(target) || diff <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0, totalHours: 0 };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    expired: false,
    days,
    hours,
    minutes,
    seconds,
    totalHours: Math.floor(totalSeconds / 3600),
  };
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatNum(n: number): string {
  return n.toLocaleString('en-US');
}

export const ARC_ZH_MAP: Record<string, { zh: string; shortZh: string; polarity: 'positive' | 'tragic'; path: string }> = {
  'Man in Hole': {
    zh: '跌谷爬出（Man in Hole）',
    shortZh: '跌谷爬出',
    polarity: 'positive',
    path: 'M 4 14 Q 16 26, 26 26 Q 36 26, 48 13',
  },
  'Double Man in Hole': {
    zh: '两度遇挫再起（Double）',
    shortZh: '双谷回升',
    polarity: 'positive',
    path: 'M 4 13 Q 11 26, 17 26 Q 23 26, 26 15 Q 31 26, 37 26 Q 43 26, 48 12',
  },
  Cinderella: {
    zh: '灰姑娘式跃升（Cinderella）',
    shortZh: '先升挫再跃',
    polarity: 'positive',
    path: 'M 4 24 Q 14 14, 21 12 Q 28 24, 33 24 Q 40 24, 48 6',
  },
  'Rags to Riches': {
    zh: '一路上升（Rags to Riches）',
    shortZh: '一路上升',
    polarity: 'positive',
    path: 'M 4 26 Q 22 20, 48 6',
  },
  'Riches to Rags': {
    zh: '一路下行（Riches to Rags）',
    shortZh: '一路下行',
    polarity: 'tragic',
    path: 'M 4 7 Q 26 14, 48 26',
  },
  Oedipus: {
    zh: '跌起再终坠（Oedipus）',
    shortZh: '挫起终坠',
    polarity: 'tragic',
    path: 'M 4 12 Q 13 24, 19 24 Q 26 11, 32 11 Q 40 11, 48 26',
  },
  Icarus: {
    zh: '登高坠落（Icarus）',
    shortZh: '登高坠落',
    polarity: 'tragic',
    path: 'M 4 24 Q 18 6, 28 7 Q 38 8, 48 26',
  },
};

export const DOC_THEME_ZH: Record<string, { label: string; desc: string }> = {
  characters_motivation_emotion: { label: '人物塑造、动机与情感共鸣', desc: '角色立得住、让人牵挂或共情' },
  ending_resolution: { label: '结局是否满意、有没有收住', desc: '收束完整、余韵与交代到位' },
  suspense_twist_surprise: { label: '悬念、反转与惊喜感', desc: '出人意料、让人想往下看' },
  conflict_stakes_action: { label: '冲突、赌注与戏剧对抗', desc: '张力充足、矛盾推进紧凑' },
  logic_coherence_plot_holes: { label: '逻辑合理性、连贯性与漏洞', desc: '前后自洽、没有硬伤漏洞' },
  pacing_flow_detail: { label: '节奏、流畅度与具体细节', desc: '推进不拖沓、事件落地' },
  repetition_cliche_boring: { label: '重复、老套、平淡或无聊', desc: '批评套路化、缺乏新意' },
};

export const TP_LABELS: Record<string, { short: string; zh: string }> = {
  tp1: { short: 'TP1', zh: '开端诱发事件' },
  tp2: { short: 'TP2', zh: '局势变化' },
  tp3: { short: 'TP3', zh: '中段不可逆转折' },
  tp4: { short: 'TP4', zh: '重大危机 / 低谷' },
  tp5: { short: 'TP5', zh: '高潮与核心解决' },
};

export const CATEGORY_ZH: Record<string, string> = {
  factual_detail: '事实细节',
  timeline_plot: '时间线与情节',
  world_building: '世界观',
  characterization: '人物设定',
  narrative_style: '叙事风格',
};
