import React, { useCallback } from 'react';
import {
  BookOpen,
  CalendarClock,
  Command,
  Database,
  Eye,
  EyeOff,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Moon,
  Search,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import type { TabId } from '../types/research';
import { AtmosphericSky } from './AtmosphericSky';

interface LayoutProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  blindMode: boolean;
  onToggleBlindMode: () => void;
  skyPaused: boolean;
  onToggleSkyPaused: () => void;
  onOpenSearch: () => void;
  syncedAt: string;
  planVersion: string;
  issueOpenCount: number;
  children: React.ReactNode;
}

export const NAV_ITEMS: {
  id: TabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}[] = [
  { id: 'overview', label: '总览与进度', shortLabel: '总览', icon: LayoutDashboard },
  { id: 'experiments', label: '实验与热力图', shortLabel: '实验', icon: FlaskConical },
  { id: 'timeline', label: '冲刺时间线', shortLabel: '时间线', icon: CalendarClock },
  { id: 'assets', label: '数据与文献库', shortLabel: '资产', icon: Database },
  { id: 'issues', label: '问题与踩坑', shortLabel: '问题', icon: ShieldAlert },
  { id: 'notes', label: '研究笔记', shortLabel: '笔记', icon: FileText },
];

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  blindMode,
  onToggleBlindMode,
  skyPaused,
  onToggleSkyPaused,
  onOpenSearch,
  syncedAt,
  planVersion,
  issueOpenCount,
  children,
}) => {
  // Cursor-reactive radial glow handler for Chora-style liquid glass capsules
  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, []);

  const showAtmosphericStage = activeTab === 'overview';

  return (
    <div className="min-h-screen flex flex-col pb-22 md:pb-12">
      {/* Chora-style 3-Cluster Floating Liquid Glass Header */}
      <header className="fixed top-0 left-0 right-0 z-30 pointer-events-none px-3 sm:px-6 pt-3">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-2 sm:gap-3">
          {/* Cluster 1: Brand Liquid Pill */}
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            onPointerMove={handlePointerMove}
            className="liquid-glass pressable pointer-events-auto rounded-full px-3 sm:px-3.5 h-10 sm:h-11 inline-flex items-center gap-2.5 cursor-pointer min-w-0 max-w-[62vw] sm:max-w-none"
          >
            <svg viewBox="0 0 32 32" className="w-5 h-5 shrink-0" aria-hidden="true">
              <path
                d="M3 21 C 9 21, 11 26, 15.5 17.5 C 20 9, 23.5 7.5, 29 10.5"
                fill="none"
                stroke="var(--ink)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="26" cy="9.4" r="3" fill="var(--vermilion)" />
            </svg>
            <span className="font-editorial text-sm sm:text-[15px] font-semibold tracking-tight truncate" style={{ color: 'var(--ink)' }}>
              {blindMode ? 'Plot Research' : 'Plot Studio'}
            </span>
            <span
              className="hidden xl:inline-flex font-mono-num text-[10px] px-1.5 py-0.5 rounded-full"
              style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-3)' }}
            >
              {planVersion.split(' ')[0]}
            </span>
          </button>

          {/* Cluster 2: Centered 6-Tab Floating Navigation Capsule (Desktop) */}
          <nav
            onPointerMove={handlePointerMove}
            className="liquid-glass pointer-events-auto hidden md:flex items-center rounded-full p-1 gap-0.5 max-w-[60vw] overflow-x-auto no-scrollbar"
            aria-label="研究看板主导航"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className="pressable inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[13px] font-medium cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: isActive ? 'var(--surface)' : 'transparent',
                    color: isActive ? 'var(--ink)' : 'var(--ink-2)',
                    boxShadow: isActive ? 'var(--shadow-hair)' : 'none',
                  }}
                >
                  <span>{item.label}</span>
                  {item.id === 'issues' && issueOpenCount > 0 && (
                    <span
                      className="font-mono-num text-[10px] px-1.5 py-0.2 rounded-full"
                      style={{
                        backgroundColor: isActive ? 'var(--vermilion-soft)' : 'var(--surface-2)',
                        color: isActive ? 'var(--vermilion)' : 'var(--ink-3)',
                      }}
                    >
                      {issueOpenCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Cluster 3: Right Utility Liquid Pill */}
          <div
            onPointerMove={handlePointerMove}
            className="liquid-glass pointer-events-auto rounded-full p-1 h-10 sm:h-11 inline-flex items-center gap-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={onOpenSearch}
              className="pressable h-8 sm:h-9 px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
              style={{ color: 'var(--ink-2)' }}
              aria-label="全局快速检索"
              title="全局快速检索 (⌘K)"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">检索</span>
            </button>

            <button
              type="button"
              onClick={onToggleBlindMode}
              className="pressable h-8 sm:h-9 px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: blindMode ? 'var(--vermilion-soft)' : 'transparent',
                color: blindMode ? 'var(--vermilion)' : 'var(--ink-2)',
              }}
              aria-label={blindMode ? '切换回完整档案' : '开启双盲匿名视图'}
              title="切换双盲匿名视图"
            >
              {blindMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{blindMode ? '双盲中' : '完整'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="pressable w-8 h-8 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
              style={{ color: 'var(--ink-2)' }}
              aria-label={theme === 'light' ? '切换到暮紫夜空深色模式' : '切换到丁香纸白浅色模式'}
              title={theme === 'light' ? '暮紫星夜深色模式' : '淡紫晴云浅色模式'}
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Atmospheric Painterly Cloudscape Hero Backdrop on Overview */}
      {showAtmosphericStage ? (
        <AtmosphericSky theme={theme} paused={skyPaused} onTogglePause={onToggleSkyPaused} />
      ) : (
        <div className="h-18 sm:h-20" />
      )}

      {/* Double-Blind Safety Notice Strip */}
      {blindMode && (
        <div className={`max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 ${showAtmosphericStage ? '-mt-2 mb-3 relative z-10' : 'mb-4'}`}>
          <div
            className="rounded-2xl px-4 py-2 text-xs flex items-center gap-2 border"
            style={{
              backgroundColor: 'var(--vermilion-soft)',
              borderColor: 'color-mix(in srgb, var(--vermilion) 28%, transparent)',
              color: 'var(--vermilion)',
            }}
          >
            <EyeOff className="w-3.5 h-3.5 shrink-0" />
            <span>
              <strong>双盲匿名视图已开启</strong>：已隐藏具体未公开方法构想、内部代号与敏感研究笔记，并默认启用 <code className="font-mono-num">noindex</code> 防搜索引擎抓取。
            </span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 pb-8 ${
          showAtmosphericStage ? (blindMode ? 'pt-1' : '-mt-16 sm:-mt-20 relative z-10') : 'pt-2'
        }`}
      >
        {children}
      </main>

      {/* Editorial Studio Footer */}
      <footer
        className="max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 border-t text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}
      >
        <div className="flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>
            {blindMode
              ? 'Plot Research Ledger · 双盲匿名研究档案（已隐去作者标识与未公开方法构想，仅保留公开实证统计）。'
              : 'Plot Intelligence 个人研究可视化档案 · 所有统计指标均同步自本地实测脚本，明确区分「已实测数据」与「待检验猜想」。'}
          </span>
        </div>
        <div className="font-mono-num flex items-center gap-3 shrink-0">
          <span>数据同步：{syncedAt}</span>
          <span>·</span>
          <span>npm run deploy 一键发布</span>
        </div>
      </footer>

      {/* Bottom-right Floating Liquid Glass Quick Search Pill (Desktop, echoing Chora bot pill) */}
      <button
        type="button"
        onClick={onOpenSearch}
        onPointerMove={handlePointerMove}
        className="liquid-glass pressable hidden md:inline-flex fixed right-6 bottom-5 z-30 rounded-full px-3.5 h-10 items-center gap-2 text-xs font-medium cursor-pointer"
        style={{ color: 'var(--ink)' }}
        aria-label="打开全局研究速查面板"
      >
        <Command className="w-3.5 h-3.5" style={{ color: 'var(--vermilion)' }} />
        <span>研究速查</span>
        <kbd
          className="font-mono-num text-[10px] px-1.5 py-0.5 rounded-full"
          style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-3)' }}
        >
          ⌘K
        </kbd>
      </button>

      {/* Mobile Floating Bottom Navigation Capsule */}
      <nav
        className="md:hidden fixed bottom-2.5 left-3 right-3 z-30 liquid-glass rounded-2xl px-1 py-1.5 grid grid-cols-6 gap-0.5"
        aria-label="移动端导航"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className="pressable flex flex-col items-center justify-center py-1 rounded-xl text-[10px] gap-0.5 cursor-pointer"
              style={{
                color: isActive ? 'var(--vermilion)' : 'var(--ink-2)',
                backgroundColor: isActive ? 'var(--vermilion-soft)' : 'transparent',
              }}
            >
              <Icon className="w-4 h-4" />
              <span className="font-medium truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
