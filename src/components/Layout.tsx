import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Command,
  Eye,
  EyeOff,
  Feather,
  FlaskConical,
  GitBranch,
  LayoutDashboard,
  Library,
  Moon,
  Pin,
  Search,
  Sun,
} from 'lucide-react';
import type { TabId } from '../types/research';
import { JiuzhaigouSky, type SeasonId } from './JiuzhaigouSky';

interface LayoutProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  season: SeasonId;
  onChangeSeason: (s: SeasonId) => void;
  blindMode: boolean;
  onToggleBlindMode: () => void;
  skyPaused: boolean;
  onToggleSkyPaused: () => void;
  onOpenSearch: () => void;
  syncedAt: string;
  planVersion: string;
  clueCount: number;
  skyRightOverlay?: React.ReactNode;
  children: React.ReactNode;
}

export const NAV_ITEMS: {
  id: TabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}[] = [
  { id: 'overview', label: '总览', shortLabel: '总览', icon: LayoutDashboard },
  { id: 'experiments', label: '实验台', shortLabel: '实验', icon: FlaskConical },
  { id: 'timeline', label: '进展树', shortLabel: '进展', icon: GitBranch },
  { id: 'assets', label: '书架', shortLabel: '书架', icon: Library },
  { id: 'issues', label: '线索板', shortLabel: '线索', icon: Pin },
  { id: 'notes', label: '随笔', shortLabel: '随笔', icon: Feather },
];

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  season,
  onChangeSeason,
  blindMode,
  onToggleBlindMode,
  skyPaused,
  onToggleSkyPaused,
  onOpenSearch,
  syncedAt,
  planVersion,
  clueCount,
  skyRightOverlay,
  children,
}) => {
  const navRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Dynamic Magnifier Liquid-Glass Lens State
  const [hoveredTab, setHoveredTab] = useState<TabId | null>(null);
  const [lensRect, setLensRect] = useState<{ left: number; width: number; ready: boolean }>({
    left: 4,
    width: 78,
    ready: false,
  });

  const targetTab = hoveredTab || activeTab;

  const measureLens = useCallback((tabId: TabId) => {
    const btn = tabRefs.current[tabId];
    if (!btn) return;
    setLensRect({
      left: btn.offsetLeft,
      width: btn.offsetWidth,
      ready: true,
    });
  }, []);

  useLayoutEffect(() => {
    measureLens(targetTab);
  }, [targetTab, measureLens]);

  useEffect(() => {
    const onResize = () => measureLens(hoveredTab || activeTab);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [activeTab, hoveredTab, measureLens]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, []);

  const showScenicBackdrop = activeTab === 'overview';
  const activeIdx = Math.max(0, NAV_ITEMS.findIndex((i) => i.id === activeTab));

  // Muted 4-Season Ambient Mineral Light-Mesh behind ALL pages so Liquid Glass refracts real color site-wide!
  const auraGradients: Record<SeasonId, { light: string; dark: string }> = {
    summer: {
      light:
        'radial-gradient(58% 44% at 14% 12%, rgba(126, 178, 198, 0.24), transparent 70%), radial-gradient(48% 42% at 86% 18%, rgba(108, 168, 152, 0.20), transparent 68%), radial-gradient(52% 46% at 52% 88%, rgba(188, 164, 130, 0.16), transparent 72%)',
      dark:
        'radial-gradient(56% 42% at 16% 14%, rgba(34, 96, 118, 0.28), transparent 70%), radial-gradient(48% 40% at 84% 20%, rgba(28, 92, 90, 0.24), transparent 68%), radial-gradient(50% 42% at 50% 88%, rgba(44, 62, 86, 0.22), transparent 72%)',
    },
    spring: {
      light:
        'radial-gradient(56% 44% at 16% 14%, rgba(224, 178, 192, 0.24), transparent 70%), radial-gradient(48% 42% at 84% 18%, rgba(132, 184, 168, 0.20), transparent 68%), radial-gradient(52% 46% at 50% 88%, rgba(180, 198, 214, 0.18), transparent 72%)',
      dark:
        'radial-gradient(56% 42% at 16% 14%, rgba(114, 68, 86, 0.24), transparent 70%), radial-gradient(48% 40% at 84% 20%, rgba(32, 92, 86, 0.24), transparent 68%), radial-gradient(50% 42% at 50% 88%, rgba(38, 62, 84, 0.22), transparent 72%)',
    },
    autumn: {
      light:
        'radial-gradient(56% 44% at 16% 14%, rgba(208, 166, 108, 0.24), transparent 70%), radial-gradient(48% 42% at 84% 18%, rgba(186, 118, 96, 0.19), transparent 68%), radial-gradient(52% 46% at 50% 88%, rgba(124, 164, 172, 0.18), transparent 72%)',
      dark:
        'radial-gradient(56% 42% at 16% 14%, rgba(116, 78, 42, 0.24), transparent 70%), radial-gradient(48% 40% at 84% 20%, rgba(102, 48, 44, 0.22), transparent 68%), radial-gradient(50% 42% at 50% 88%, rgba(28, 72, 86, 0.22), transparent 72%)',
    },
    winter: {
      light:
        'radial-gradient(56% 44% at 16% 14%, rgba(154, 186, 212, 0.26), transparent 70%), radial-gradient(48% 42% at 84% 18%, rgba(142, 194, 206, 0.22), transparent 68%), radial-gradient(52% 46% at 50% 88%, rgba(196, 208, 220, 0.20), transparent 72%)',
      dark:
        'radial-gradient(56% 42% at 16% 14%, rgba(44, 86, 122, 0.28), transparent 70%), radial-gradient(48% 40% at 84% 20%, rgba(36, 98, 120, 0.24), transparent 68%), radial-gradient(50% 42% at 50% 88%, rgba(32, 54, 78, 0.22), transparent 72%)',
    },
  };

  return (
    <div className="min-h-screen flex flex-col pb-22 md:pb-12 relative">
      {/* Site-Wide Diffused Seasonal Mineral Light-Mesh behind all Liquid-Glass panels */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 transition-all duration-700"
        style={{ backgroundImage: auraGradients[season][theme] }}
      />
      {/* True Optical Liquid Glass 3-Cluster Floating Header with Dynamic Magnifier Lens */}
      <header className="fixed top-0 left-0 right-0 z-30 pointer-events-none px-3 sm:px-6 pt-3">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-2 sm:gap-3">
          {/* Left Liquid Glass Brand Pill */}
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            onPointerMove={handlePointerMove}
            className="liquid-glass pressable pointer-events-auto rounded-full px-3 sm:px-3.5 h-10 sm:h-11 inline-flex items-center gap-2.5 cursor-pointer min-w-0 max-w-[60vw] sm:max-w-none"
          >
            <svg viewBox="0 0 32 32" className="w-5 h-5 shrink-0" aria-hidden="true">
              <path
                d="M3 21 C 9 21, 11 26, 15.5 17.5 C 20 9, 23.5 7.5, 29 10.5"
                fill="none"
                stroke="var(--ink)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="26" cy="9.4" r="3" fill="var(--teal)" />
            </svg>
            <span className="font-editorial text-sm sm:text-[15px] font-bold tracking-tight truncate" style={{ color: 'var(--ink)' }}>
              {blindMode ? 'Plot Research' : 'Plot Studio'}
            </span>
            <span
              className="hidden xl:inline-flex font-mono-num text-[10px] px-1.5 py-0.5 rounded-full"
              style={{ backgroundColor: 'rgba(255,255,255,0.34)', color: 'var(--ink-2)' }}
            >
              {planVersion.split(' ')[0]}
            </span>
          </button>

          {/* Center Liquid Glass Menu Bar with Dynamic Pointer-Tracking Magnifier Lens */}
          <nav
            ref={navRef}
            onPointerMove={handlePointerMove}
            onMouseLeave={() => setHoveredTab(null)}
            className="liquid-glass pointer-events-auto hidden md:flex items-center rounded-full p-1 gap-0.5 max-w-[62vw] overflow-visible"
            aria-label="研究看板主导航"
          >
            {/* Floating Optical Liquid-Glass Magnifier Lens Capsule */}
            <span
              aria-hidden="true"
              className={`liquid-lens ${hoveredTab ? 'liquid-lens-magnifying' : ''}`}
              style={{
                width: `${lensRect.width}px`,
                transform: `translate3d(${lensRect.left}px, 0, 0) scaleY(${hoveredTab ? 1.12 : 1})`,
                opacity: lensRect.ready ? 1 : 0,
              }}
            />

            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const isMagnified = targetTab === item.id;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    tabRefs.current[item.id] = el;
                  }}
                  type="button"
                  onMouseEnter={() => setHoveredTab(item.id)}
                  onFocus={() => setHoveredTab(item.id)}
                  onBlur={() => setHoveredTab(null)}
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className="relative z-10 inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[13px] font-medium cursor-pointer whitespace-nowrap transition-transform duration-200"
                  style={{
                    color: isMagnified ? 'var(--ink)' : 'var(--ink-2)',
                    transform: isMagnified && hoveredTab ? 'scale(1.07)' : 'scale(1)',
                  }}
                >
                  <Icon
                    className="w-3.5 h-3.5 transition-colors duration-200"
                    style={{
                      color: isActive || isMagnified ? 'var(--teal)' : 'var(--ink-3)',
                    }}
                  />
                  <span>{item.label}</span>
                  {item.id === 'issues' && clueCount > 0 && (
                    <span
                      className="font-mono-num text-[10px] px-1.5 rounded-full"
                      style={{
                        backgroundColor: isMagnified ? 'var(--vermilion-soft)' : 'rgba(255,255,255,0.28)',
                        color: isMagnified ? 'var(--vermilion)' : 'var(--ink-2)',
                      }}
                    >
                      {clueCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Liquid Glass Utility Pill */}
          <div
            onPointerMove={handlePointerMove}
            className="liquid-glass pointer-events-auto rounded-full p-1 h-10 sm:h-11 inline-flex items-center gap-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={onOpenSearch}
              className="pressable h-8 sm:h-9 px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer hover:bg-white/25"
              style={{ color: 'var(--ink)' }}
              aria-label="全局快速检索"
              title="全局快速检索 (⌘K)"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">检索</span>
            </button>

            <button
              type="button"
              onClick={onToggleBlindMode}
              className={`pressable h-8 sm:h-9 px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                blindMode ? 'liquid-active-thumb' : ''
              }`}
              style={{
                color: blindMode ? 'var(--vermilion)' : 'var(--ink)',
              }}
              aria-label={blindMode ? '切换回完整档案' : '开启双盲匿名视图'}
              title="切换双盲匿名视图"
            >
              {blindMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{blindMode ? '双盲' : '完整'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="pressable w-8 h-8 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center cursor-pointer hover:bg-white/25"
              style={{ color: 'var(--ink)' }}
              aria-label={theme === 'light' ? '切换到星夜深色模式' : '切换到晴空浅色模式'}
              title={theme === 'light' ? '深色星夜湖景' : '浅色晴空湖景'}
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Jiuzhaigou Five-Color Lake 4-Season Hi-Bit Pixel Backdrop */}
      {showScenicBackdrop ? (
        <JiuzhaigouSky
          theme={theme}
          season={season}
          onChangeSeason={onChangeSeason}
          paused={skyPaused}
          onTogglePause={onToggleSkyPaused}
          rightOverlay={skyRightOverlay}
        />
      ) : (
        <div className="h-18 sm:h-20" />
      )}

      {/* Compact Double-Blind Pill Banner */}
      {blindMode && (
        <div className={`max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 ${showScenicBackdrop ? '-mt-4 mb-3 relative z-10' : 'mb-4'}`}>
          <div
            className="rounded-full px-4 py-1.5 text-xs inline-flex items-center gap-2 border"
            style={{
              backgroundColor: 'var(--vermilion-soft)',
              borderColor: 'color-mix(in srgb, var(--vermilion) 28%, transparent)',
              color: 'var(--vermilion)',
            }}
          >
            <EyeOff className="w-3.5 h-3.5 shrink-0" />
            <span>双盲匿名视图已开启 · 已隐去未公开细节与敏感随笔</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 pb-8 ${
          showScenicBackdrop ? (blindMode ? 'pt-1' : '-mt-16 sm:-mt-20 lg:-mt-22 relative z-10') : 'pt-2'
        }`}
      >
        {children}
      </main>

      {/* Minimalist Archival Footer */}
      <footer
        className="max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-8 border-t text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2"
        style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}
      >
        <div className="flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>
            {blindMode ? 'Plot Research Studio · 双盲匿名视图' : 'Plot Studio · 实证数据驱动的情节研究手记'}
          </span>
        </div>
        <div className="font-mono-num flex items-center gap-3 shrink-0">
          <span>同步 {syncedAt}</span>
        </div>
      </footer>

      {/* Bottom-right Floating Liquid Glass Quick Search */}
      <button
        type="button"
        onClick={onOpenSearch}
        onPointerMove={handlePointerMove}
        className="liquid-glass pressable hidden md:inline-flex fixed right-6 bottom-5 z-30 rounded-full px-3.5 h-10 items-center gap-2 text-xs font-medium cursor-pointer"
        style={{ color: 'var(--ink)' }}
        aria-label="打开全局研究速查面板"
      >
        <Command className="w-3.5 h-3.5" style={{ color: 'var(--teal)' }} />
        <span>速查</span>
        <kbd
          className="font-mono-num text-[10px] px-1.5 py-0.5 rounded-full"
          style={{ backgroundColor: 'rgba(255,255,255,0.38)', color: 'var(--ink-2)' }}
        >
          ⌘K
        </kbd>
      </button>

      {/* Mobile Floating Liquid Glass Bottom Bar with Smooth Sliding Lens */}
      <nav
        className="md:hidden fixed bottom-2.5 left-3 right-3 z-30 liquid-glass rounded-2xl p-1 grid grid-cols-6"
        aria-label="移动端导航"
      >
        <span
          aria-hidden="true"
          className="absolute top-1 bottom-1 left-1 rounded-xl liquid-active-thumb pointer-events-none transition-transform duration-300"
          style={{
            width: 'calc((100% - 8px) / 6)',
            transform: `translate3d(${activeIdx * 100}%, 0, 0)`,
            transitionTimingFunction: 'var(--ease-liquid)',
          }}
        />
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className="relative z-10 flex flex-col items-center justify-center py-1 rounded-xl text-[10px] gap-0.5 cursor-pointer transition-transform duration-200"
              style={{
                color: isActive ? 'var(--teal)' : 'var(--ink-2)',
                transform: isActive ? 'scale(1.05)' : 'scale(1)',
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
