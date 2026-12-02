import React from 'react';
import {
  BookOpen,
  CalendarClock,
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

interface LayoutProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  blindMode: boolean;
  onToggleBlindMode: () => void;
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
  onOpenSearch,
  syncedAt,
  planVersion,
  issueOpenCount,
  children,
}) => {
  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-10">
      {/* Top Archival Masthead */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md border-b"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg) 88%, transparent)',
          borderColor: 'var(--border)',
        }}
      >
        {/* Double-blind safety banner when toggled ON */}
        {blindMode && (
          <div
            className="text-xs px-4 py-1.5 flex items-center justify-center gap-2 border-b"
            style={{
              backgroundColor: 'var(--vermilion-soft)',
              borderColor: 'color-mix(in srgb, var(--vermilion) 28%, transparent)',
              color: 'var(--vermilion)',
            }}
          >
            <EyeOff className="w-3.5 h-3.5 shrink-0" />
            <span>
              <strong>双盲匿名视图已开启</strong>：已隐去具体未发表方法构想、内部代号细节与敏感笔记，并启用 <code className="font-mono-num">noindex</code> 防搜索引擎抓取。
            </span>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-15 flex items-center justify-between gap-2 sm:gap-3">
            {/* Brand mark */}
            <button
              type="button"
              onClick={() => onSelectTab('overview')}
              className="flex items-center gap-2.5 sm:gap-3 text-left group pressable cursor-pointer min-w-0 flex-1"
            >
              <div
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center border shrink-0"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border-strong)',
                }}
                aria-hidden="true"
              >
                <svg viewBox="0 0 36 36" className="w-5 h-5 sm:w-6 sm:h-6">
                  <path
                    d="M4 24 C 10 24, 12 29, 17 20 C 22 11, 26 9, 32 12"
                    fill="none"
                    stroke="var(--navy)"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M4 25 C 12 24, 15 26, 20 18 C 24 12, 28 16, 32 17"
                    fill="none"
                    stroke="var(--ochre)"
                    strokeWidth="1.6"
                    strokeDasharray="2.5 2.5"
                    strokeLinecap="round"
                  />
                  <circle cx="28.5" cy="10.8" r="3" fill="var(--vermilion)" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-editorial font-bold text-sm sm:text-lg tracking-tight truncate">
                    {blindMode ? 'Plot Research Ledger' : 'Plot Intelligence'}
                  </span>
                  <span
                    className="hidden sm:inline-flex items-center text-[11px] font-mono-num px-1.5 py-0.5 rounded border shrink-0"
                    style={{
                      backgroundColor: 'var(--surface-2)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink-3)',
                    }}
                  >
                    {planVersion}
                  </span>
                </div>
                <p className="hidden sm:block text-[11px] truncate" style={{ color: 'var(--ink-3)' }}>
                  大语言模型情节数据、生成与评测研究档案
                </p>
              </div>
            </button>

            {/* Right Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenSearch}
                className="pressable inline-flex items-center gap-2 p-2 sm:px-2.5 sm:py-1.5 rounded-lg border text-xs cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--ink-2)',
                }}
                aria-label="全局快速检索"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">检索论文 / 实验 / 坑点</span>
                <kbd
                  className="hidden md:inline-block font-mono-num text-[10px] px-1.5 py-0.5 rounded border"
                  style={{
                    backgroundColor: 'var(--surface-2)',
                    borderColor: 'var(--border)',
                    color: 'var(--ink-3)',
                  }}
                >
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={onToggleBlindMode}
                className="pressable inline-flex items-center gap-1.5 p-2 sm:px-2.5 sm:py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: blindMode ? 'var(--vermilion-soft)' : 'var(--surface)',
                  borderColor: blindMode ? 'var(--vermilion)' : 'var(--border)',
                  color: blindMode ? 'var(--vermilion)' : 'var(--ink-2)',
                }}
                title="切换双盲匿名视图：隐藏未发表细节与敏感研究笔记"
                aria-label={blindMode ? '切换回完整档案' : '开启双盲匿名视图'}
              >
                {blindMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{blindMode ? '双盲匿名' : '完整档案'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                className="pressable p-2 rounded-lg border cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--ink-2)',
                }}
                aria-label={theme === 'light' ? '切换到深夜写稿深色模式' : '切换到纸感浅色模式'}
                title={theme === 'light' ? '深夜写稿模式' : '纸白手稿模式'}
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>
            </div>
          </div>

          {/* Desktop Editorial Tab Bar */}
          <nav className="hidden md:flex items-center gap-1 -mb-px overflow-x-auto" aria-label="研究看板主导航">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className="pressable relative inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium cursor-pointer whitespace-nowrap"
                  style={{
                    color: isActive ? 'var(--ink)' : 'var(--ink-3)',
                  }}
                >
                  <Icon
                    className="w-4 h-4"
                    style={{ color: isActive ? 'var(--vermilion)' : 'var(--ink-3)' }}
                  />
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
                  {isActive && (
                    <span
                      className="absolute left-2 right-2 bottom-0 h-[2px] rounded-full"
                      style={{ backgroundColor: 'var(--vermilion)' }}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* Editorial Footer */}
      <footer
        className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 border-t text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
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
          <span>运行 npm run sync 即可刷新</span>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t backdrop-blur-md px-1 py-1.5 grid grid-cols-6 gap-0.5"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--surface) 94%, transparent)',
          borderColor: 'var(--border)',
        }}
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
              className="pressable flex flex-col items-center justify-center py-1 rounded-lg text-[10px] gap-0.5 cursor-pointer"
              style={{
                color: isActive ? 'var(--vermilion)' : 'var(--ink-3)',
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
