export type TabId =
  | 'overview'
  | 'experiments'
  | 'timeline'
  | 'assets'
  | 'issues'
  | 'notes';

export interface DeadlineItem {
  id: string;
  name: string;
  role: string;
  isoUtc: string;
  displayAoE: string;
  displayLocalHint: string;
  note: string;
  url: string;
}

export interface GateItem {
  id: string;
  label: string;
  sub: string;
  date: string;
  day: number;
  status: 'done' | 'upcoming' | 'pending';
}

export interface KpiItem {
  label: string;
  value: string;
  unit: string;
  sub: string;
}

export interface CalendarDay {
  date: string;
  level: number;
  done: boolean;
  milestone?: string;
  events: string[];
}

export interface HypothesisItem {
  id: string;
  title: string;
  plainQuestion: string;
  status: 'done' | 'in_progress' | 'pending';
  statusZh: string;
  verifiedSignal: string;
  unverifiedGap: string;
  supportsRoutes: string[];
  progressPct: number;
}

export interface CandidateRoute {
  id: string;
  code: string;
  name: string;
  publicAlias: string;
  lockCondition: string;
  deliverable: string;
  strengthNow: string;
  riskNow: string;
  evidenceScore: number;
}

export interface SprintTask {
  text: string;
  done: boolean;
}

export interface SprintWeek {
  week: string;
  dates: string;
  days: string;
  status: 'done' | 'in_progress' | 'pending';
  title: string;
  gate: string;
  tasks: SprintTask[];
}

export interface LongTermPhase {
  id: string;
  name: string;
  status: 'done' | 'in_progress' | 'pending';
  desc: string;
}

export interface SubtypeInfo {
  id: string;
  labelZh: string;
  category: string;
  categoryZh: string;
  depth: 'surface' | 'mixed' | 'mid' | 'deep';
  bugs: number;
  sharePct: number;
}

export interface SubtypeCell {
  bugs: number;
  storyPct: number;
  per10kWords: number;
}

export interface ConStoryModel {
  id: string;
  name: string;
  family: string;
  tier: string;
  validStories: number;
  medianWords: number;
  meanWords: number;
  buggyRatePct: number;
  totalBugs: number;
  avgBugsPerStory: number;
  bugsPer10k: number;
  byTask: Record<
    string,
    {
      stories: number;
      buggy_rate_pct: number;
      avg_bugs: number;
      bugs_per_10k_units: number;
    }
  >;
  bySubtype: Record<string, SubtypeCell>;
}

export interface SampleQuote {
  model: string;
  modelName: string;
  storyId: string;
  task: string;
  subtype: string;
  subtypeZh: string;
  exactQuote: string;
  location: string;
  contradictionPair: string;
  context: string;
  auditNote: string;
}

export interface ExpACalibSample {
  calibId: string;
  source: string;
  nSents: number;
  gtArc: string;
  predArc: string;
  exact: boolean;
  soft: boolean;
  tragicMatch: boolean;
  briefReason: string;
  gtTp5Pct: number;
  predTp5Pct: number;
}

export interface ExpAJudgeModel {
  judgeModel: string;
  resolvedModel: string;
  n: number;
  exactMatchPct: number;
  exactCount: number;
  softMatchPct: number;
  softCount: number;
  tragicBinaryPct: number;
  tragicBinaryCount: number;
  predEntropyBits: number;
  gtEntropyBits: number;
  avgTpMaePct: number;
  tpMaePct: Record<string, number>;
  promptTokens: number;
  completionTokens: number;
  reasoningTokens: number;
  avgLatencySec: number;
  estCostUsd: number;
  predDist: Record<string, number>;
  gtDist: Record<string, number>;
  confusion: Record<string, Record<string, number>>;
  samples: ExpACalibSample[];
}

export interface OverlapCell {
  row: string;
  col: string;
  count: number | null;
  denom: number | null;
  pct: number | null;
  status: 'audited' | 'pending' | 'self';
  severity: 'high' | 'medium' | 'low' | 'pending' | 'none';
  note: string;
}

export interface DatasetMetric {
  label: string;
  value: string;
}

export interface DatasetSplit {
  label: string;
  value: number;
  pct: number;
  color: string;
}

export interface DatasetFlowNode {
  title: string;
  sub: string;
}

export interface DatasetSchemaField {
  name: string;
  type: string;
  role: string;
  desc: string;
}

export interface DatasetItem {
  id: string;
  name: string;
  spineTag: string;
  coverColor: string;
  kind: 'dataset' | 'benchmark';
  direction: string;
  status: 'linked' | 'partial' | 'planned' | 'audited';
  statusZh: string;
  scale: string;
  scaleScore: number;
  license: string;
  usage: string;
  caveat: string;
  url: string;
  schemaVerified: boolean;
  formatBadge: string;
  metrics: DatasetMetric[];
  splits: DatasetSplit[];
  flowNodes: DatasetFlowNode[];
  schemaFields: DatasetSchemaField[];
  samplePreview: string;
}

export interface PaperItem {
  id: string;
  title: string;
  authorYear: string;
  year: number | null;
  group: string;
  deepRead: boolean;
  crowdedWarning: string;
  summaryZh: string;
  url: string;
}

export interface ResearchGap {
  id: string;
  title: string;
  evidence: string;
  linkedRoute: string;
}

export interface IssueItem {
  id: string;
  type: 'verified_pitfall' | 'open_question' | 'risk_plan';
  typeZh: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
  impact: string;
  source: string;
  status: 'open' | 'mitigated' | 'watching';
}

export interface NoteItem {
  id: string;
  date: string;
  badge: 'verified' | 'hypothesis' | 'draft';
  badgeZh: string;
  category: string;
  title: string;
  summary: string;
  body: string;
  tags: string[];
  sensitive: boolean;
  isLocal?: boolean;
}

export interface ExpA1ModelRow {
  id: string;
  name: string;
  group: 'baseline' | '2026_new';
  medSents: number;
  medWords: number;
  tragicRatePct: number;
  clearTragedyPct: number | null;
  clearPositivePct: number | null;
  bittersweetPct: number | null;
  entropyBits: number;
  tp4Pct: number;
  tp5Pct: number;
  judgeDetail?: {
    deepseekTragicPct: number | null;
    qwenTragicPct: number | null;
    deepseekTp5Pct: number | null;
    qwenTp5Pct: number | null;
  };
  note: string;
}

export interface ExpA1Pilot {
  available: boolean;
  date: string;
  nPairs: number;
  crossJudgeAgreePct: number;
  crossJudgeTp5GapPct: number;
  totalCalls: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  estCostUsd: string;
  estCostCny: string;
  runtimeMin: string;
  models: ExpA1ModelRow[];
  costRows: {
    stage: string;
    desc: string;
    calls: number;
    tokens: string;
    cost: string;
    time: string;
  }[];
  findings: {
    id: string;
    tag: string;
    title: string;
    detail: string;
  }[];
}

export interface UpcomingExperiment {
  id: string;
  script: string;
  title: string;
  status: 'script_ready' | 'running' | 'done';
  statusZh: string;
  purpose: string;
  designSteps: { label: string; sub: string }[];
}

export interface DailyActivityDay {
  date: string;
  isFuture: boolean;
  isToday: boolean;
  count: number;
  level: number;
  experiments: number;
  dataTasks: number;
  papers: number;
  highlights: string[];
}

export interface ProgressTreeNode {
  id: string;
  date: string;
  time: string;
  branch: 'experiment' | 'audit' | 'foundation';
  branchZh: string;
  side: 'left' | 'right';
  title: string;
  summary: string;
  metrics: string[];
  artifact: string;
  jumpTab: TabId;
}

export interface ClueNode {
  id: string;
  kind: 'hypothesis' | 'pitfall' | 'bottleneck' | 'clue';
  kindZh: string;
  pinColor: string;
  code: string;
  title: string;
  short: string;
  statusZh: string;
  x: number;
  y: number;
  tilt: number;
  verified: string;
  unverified: string;
  source: string;
  isLocal?: boolean;
}

export interface ClueEdge {
  from: string;
  to: string;
  label: string;
  tone: 'danger' | 'warn' | 'solved';
}

export interface ResearchData {
  meta: {
    projectName: string;
    projectSubtitle: string;
    projectSubtitleEn: string;
    syncedAt: string;
    planVersion: string;
    currentPhase: string;
    coreQuestion: string;
    deadlines: DeadlineItem[];
    gates: GateItem[];
    kpis: KpiItem[];
  };
  sprintCalendar: CalendarDay[];
  hypotheses: HypothesisItem[];
  candidateRoutes: CandidateRoute[];
  sprintWeeks: SprintWeek[];
  longTermPhases: LongTermPhase[];
  initialAudit: {
    litvista: {
      files_total: number;
      files_nonempty: number;
      total_nodes: number;
      role_counts: Record<string, number>;
      valid_edges: number;
      backward_edges: number;
      forward_edges: number;
      char_span_median: number;
      char_span_mean: number;
      char_span_p75: number;
      char_span_p90: number;
      char_span_p95: number;
      char_span_max: number;
      edges_ge_1k_chars_pct: number;
      edges_ge_5k_chars_pct: number;
    };
    narrative_discourse: {
      counts_by_source: Record<string, number>;
      sentences_median_mean: Record<string, [number, number]>;
      words_median_mean: Record<string, [number, number]>;
      arc_counts_by_source: Record<string, Record<string, number>>;
      arc_entropy_bits: Record<string, number>;
      turning_point_relative_pos: Record<
        string,
        Record<string, { n: number; mean: number; std: number; median: number }>
      >;
    };
    doc_v2: {
      total_pairs: number;
      agreement_with_Q1_all_pct: Record<string, number>;
      agreement_with_Q1_decisive_AB_pct: Record<string, { pct: number; n_decisive_both: number }>;
      q2_rationale_words_median_mean: [number, number];
      q2_theme_mentions: Record<string, { count: number; pct: number }>;
    };
    cmu_and_booksum: {
      cmu_books_with_genre: number;
      cmu_top15_genres: [string, number][];
      cmu_mystery_crime_thriller_books: { count: number; pct_of_genred_books: number };
      cmu_speculative_scifi_fantasy_books: { count: number; pct_of_genred_books: number };
      booksum_total_rows: number;
      booksum_unique_bid_chapter_pairs: number;
      booksum_aggregate_rows: number;
      booksum_chapter_length_median_mean: [number, number];
      booksum_summary_length_median_mean: [number, number];
    };
  };
  constoryAudit: {
    modelsAnalyzed: number;
    totalValidStories: number;
    totalBugs: number;
    categoryBugs: Record<string, { bugs: number; share_pct: number }>;
    subtypes: SubtypeInfo[];
    models: ConStoryModel[];
    sampleQuotes: SampleQuote[];
  };
  expA: {
    arcs: string[];
    status: string;
    note: string;
    models: ExpAJudgeModel[];
  };
  expA1Pilot: ExpA1Pilot;
  upcomingExperiments: UpcomingExperiment[];
  dailyActivity: DailyActivityDay[];
  progressTree: ProgressTreeNode[];
  clueBoard: {
    nodes: ClueNode[];
    edges: ClueEdge[];
  };
  overlapMatrix: {
    rows: { id: string; label: string; size: string }[];
    cols: { id: string; label: string; size: string }[];
    cells: OverlapCell[];
  };
  datasets: DatasetItem[];
  papers: PaperItem[];
  researchGaps: ResearchGap[];
  issues: IssueItem[];
  notes: NoteItem[];
}
