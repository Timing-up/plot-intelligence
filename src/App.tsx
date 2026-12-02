import React, { useEffect, useState } from 'react';
import rawData from './data/researchData.json';
import type { ResearchData, TabId } from './types/research';
import { Layout } from './components/Layout';
import type { SeasonId } from './components/JiuzhaigouSky';
import { FlipCountdown } from './components/FlipCountdown';
import { CommandPalette } from './components/CommandPalette';
import { HeroStoryArc } from './components/HeroStoryArc';
import { ResearchTreeTimeline } from './components/ResearchTreeTimeline';
import { ExperimentLab } from './components/ExperimentLab';
import { AssetLibrary } from './components/AssetLibrary';
import { ClueBoard } from './components/ClueBoard';
import { ResearchNotes } from './components/ResearchNotes';

const data = rawData as unknown as ResearchData;

const THEME_KEY = 'plot_atlas_theme_v1';
const BLIND_KEY = 'plot_atlas_blind_mode_v1';
const SEASON_KEY = 'plot_atlas_season_v1';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [searchOpen, setSearchOpen] = useState(false);
  const [skyPaused, setSkyPaused] = useState(false);
  const [assetQueryHint, setAssetQueryHint] = useState('');
  const [highlightModelId, setHighlightModelId] = useState<string | undefined>(undefined);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const [season, setSeason] = useState<SeasonId>(() => {
    try {
      const saved = localStorage.getItem(SEASON_KEY) as SeasonId | null;
      if (saved === 'spring' || saved === 'summer' || saved === 'autumn' || saved === 'winter') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'summer';
  });

  const [blindMode, setBlindMode] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('blind') === '1') return true;
      return localStorage.getItem(BLIND_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SEASON_KEY, season);
    } catch {
      // ignore
    }
  }, [season]);

  useEffect(() => {
    try {
      localStorage.setItem(BLIND_KEY, blindMode ? '1' : '0');
    } catch {
      // ignore
    }
  }, [blindMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleJump = (tab: TabId, hint?: string) => {
    setActiveTab(tab);
    if (tab === 'assets') {
      setAssetQueryHint(hint || '');
    } else if (tab === 'experiments') {
      setHighlightModelId(hint);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clueCount = data.clueBoard.nodes.length;

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
      season={season}
      onChangeSeason={setSeason}
      blindMode={blindMode}
      onToggleBlindMode={() => setBlindMode((b) => !b)}
      skyPaused={skyPaused}
      onToggleSkyPaused={() => setSkyPaused((p) => !p)}
      onOpenSearch={() => setSearchOpen(true)}
      syncedAt={data.meta.syncedAt}
      planVersion={data.meta.planVersion}
      clueCount={clueCount}
      skyRightOverlay={<FlipCountdown deadlines={data.meta.deadlines} />}
    >
      {activeTab === 'overview' && (
        <div className="space-y-5 animate-panel-enter">
          <HeroStoryArc
            data={data}
            blindMode={blindMode}
            onGoExperiments={() => handleJump('experiments')}
            onGoProgressTree={() => handleJump('timeline')}
          />

          {/* Clean Archival Metric Strip (4 real workspace figures) */}
          <section
            className="manuscript-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x overflow-hidden"
            style={{ borderColor: 'var(--border)' }}
            aria-label="核心实测数据概览"
          >
            {data.meta.kpis.map((kpi) => (
              <div key={kpi.label} className="px-5 py-4 flex flex-col justify-between gap-0.5" style={{ borderColor: 'var(--border)' }}>
                <div className="text-[11px] font-medium" style={{ color: 'var(--ink-3)' }}>
                  {kpi.label}
                </div>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="font-mono-num text-2xl font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
                    {kpi.value}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--ink-3)' }}>
                    {kpi.unit}
                  </span>
                </div>
              </div>
            ))}
          </section>

          {/* Compact Vertical Branching Research Tree Preview */}
          <ResearchTreeTimeline
            nodes={data.progressTree}
            compact
            onJumpTab={(tab) => handleJump(tab)}
            onExpandAllView={() => handleJump('timeline')}
          />
        </div>
      )}

      {activeTab === 'experiments' && (
        <ExperimentLab data={data} highlightModelId={highlightModelId} />
      )}

      {activeTab === 'timeline' && (
        <ResearchTreeTimeline
          nodes={data.progressTree}
          onJumpTab={(tab) => handleJump(tab)}
        />
      )}

      {activeTab === 'assets' && (
        <AssetLibrary
          key={assetQueryHint || 'default'}
          datasets={data.datasets}
          papers={data.papers}
          gaps={data.researchGaps}
          overlapMatrix={data.overlapMatrix}
          blindMode={blindMode}
          initialQuery={assetQueryHint}
        />
      )}

      {activeTab === 'issues' && (
        <ClueBoard nodes={data.clueBoard.nodes} edges={data.clueBoard.edges} />
      )}

      {activeTab === 'notes' && (
        <ResearchNotes repoNotes={data.notes} blindMode={blindMode} />
      )}

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        data={data}
        blindMode={blindMode}
        onJump={handleJump}
      />
    </Layout>
  );
};
export default App;
