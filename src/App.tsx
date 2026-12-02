import React, { useEffect, useState } from 'react';
import rawData from './data/researchData.json';
import type { ResearchData, TabId } from './types/research';
import { Layout } from './components/Layout';
import type { SeasonId } from './components/JiuzhaigouSky';
import { FlipCountdown } from './components/FlipCountdown';
import { CommandPalette } from './components/CommandPalette';
import { HeroStoryArc } from './components/HeroStoryArc';
import { ActivityHeatmap } from './components/ActivityHeatmap';
import { HypothesisBoard } from './components/HypothesisBoard';
import { SprintTimeline } from './components/SprintTimeline';
import { ConStoryHeatmap } from './components/ConStoryHeatmap';
import { NarrativeCharts } from './components/NarrativeCharts';
import { ExpACalibration } from './components/ExpACalibration';
import { AssetLibrary } from './components/AssetLibrary';
import { IssueTracker } from './components/IssueTracker';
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

  const openIssueCount = data.issues.filter((i) => i.status === 'open').length;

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
      issueOpenCount={openIssueCount}
      skyRightOverlay={<FlipCountdown deadlines={data.meta.deadlines} />}
    >
      {activeTab === 'overview' && (
        <div className="space-y-5 animate-panel-enter">
          <HeroStoryArc
            data={data}
            blindMode={blindMode}
            onGoExperiments={() => handleJump('experiments')}
            onGoTimeline={() => handleJump('timeline')}
            onGoAssets={() => handleJump('assets')}
          />

          {/* Compact 4 KPI Ribbon */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="核心实测数据概览">
            {data.meta.kpis.map((kpi) => (
              <div key={kpi.label} className="manuscript-card px-4 py-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium" style={{ color: 'var(--ink-3)' }}>
                    {kpi.label}
                  </div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="font-mono-num text-2xl font-bold" style={{ color: 'var(--ink)' }}>
                      {kpi.value}
                    </span>
                    <span className="text-xs" style={{ color: 'var(--ink-3)' }}>
                      {kpi.unit}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </section>

          {/* Compact Activity Strip */}
          <ActivityHeatmap days={data.sprintCalendar} />

          {/* Interactive Evidence Flow Graph (Hypotheses -> Routes) */}
          <HypothesisBoard
            hypotheses={data.hypotheses}
            routes={data.candidateRoutes}
            blindMode={blindMode}
          />
        </div>
      )}

      {activeTab === 'experiments' && (
        <div className="space-y-5 animate-panel-enter">
          <ConStoryHeatmap
            models={data.constoryAudit.models}
            subtypes={data.constoryAudit.subtypes}
            quotes={data.constoryAudit.sampleQuotes}
            totalStories={data.constoryAudit.totalValidStories}
            totalBugs={data.constoryAudit.totalBugs}
            highlightModelId={highlightModelId}
          />

          <NarrativeCharts
            initialAudit={data.initialAudit}
            models={data.constoryAudit.models}
          />

          <ExpACalibration
            arcs={data.expA.arcs}
            note={data.expA.note}
            models={data.expA.models}
          />
        </div>
      )}

      {activeTab === 'timeline' && (
        <SprintTimeline
          phases={data.longTermPhases}
          weeks={data.sprintWeeks}
          blindMode={blindMode}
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

      {activeTab === 'issues' && <IssueTracker issues={data.issues} />}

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
