export type Language = 'id' | 'en';

export type AiModelId = 'gemini-search' | 'chatgpt-search' | 'perplexity-sonar' | 'claude-web';

export interface ProjectBrand {
  id: string;
  name: string;
  domain: string;
  industry: string;
  aliases: string[];
  competitors: { name: string; domain: string }[];
  whiteLabelAgency?: string;
}

export interface PromptItem {
  id: string;
  text: string;
  intent: 'recommendation' | 'pricing' | 'comparison' | 'how-to' | 'local' | 'brand';
  lang: Language;
  cluster: string;
}

export interface CitationItem {
  url: string;
  domain: string;
  title?: string;
  position: number;
}

export interface ModelRunResult {
  id: string;
  promptId: string;
  promptText: string;
  model: AiModelId;
  modelLabel: string;
  runAt: string;
  answerMarkdown: string;
  brandMentioned: boolean;
  mentionPosition: number | null; // 1 = first brand mentioned, null = not mentioned
  sentiment: 'positive' | 'neutral' | 'negative';
  competitorsMentioned: string[];
  citations: CitationItem[];
  brandCited: boolean;
  latencyMs: number;
  estimatedCostUsd: number;
  isLive?: boolean;
}

export type BotCategory = 'training' | 'search' | 'user-triggered';
export type BotAccessStatus = 'allowed' | 'blocked' | 'partial';

export interface AiBotRule {
  id: string;
  name: string;
  vendor: string;
  category: BotCategory;
  status: BotAccessStatus;
  matchedRule: string;
  recommendation: string;
}

export interface StaticAuditIssue {
  id: string;
  area: 'robots' | 'llms' | 'nojs' | 'schema' | 'usability' | 'acp';
  severity: 'critical' | 'warning' | 'pass';
  title: string;
  detail: string;
}

export interface PageNoJsSummary {
  url: string;
  label: string;
  httpStatus: number;
  wordCount: number;
  hasPriceText: boolean;
  hasForm: boolean;
  looksLikeJsShell: boolean;
}

export interface StaticSiteAudit {
  url: string;
  auditedAt: string;
  fetchDurationMs: number;
  httpStatus: number;
  robotsFound: boolean;
  robotsRaw: string;
  botMatrix: AiBotRule[];
  llmsTxtFound: boolean;
  llmsFullTxtFound: boolean;
  llmsTxtPreview: string;
  pagesChecked?: PageNoJsSummary[];
  noJsCheck: {
    title: string;
    metaDescription: string;
    wordCount: number;
    hasPriceText: boolean;
    hasContactOrForm: boolean;
    looksLikeJsShell: boolean;
    missingElements: string[];
  };
  structuredData: {
    foundTypes: string[];
    hasProductOrOffer: boolean;
    hasFaq: boolean;
    hasOrganization: boolean;
    hasLocalBusiness: boolean;
    rawCount: number;
  };
  agentUsability: {
    totalButtons: number;
    unlabeledButtons: number;
    totalInputs: number;
    unlabeledInputs: number;
    hasWebMcpAttributes: boolean;
    webMcpTools: string[];
    hasCaptchaSignal: boolean;
    hasLoginWallSignal: boolean;
    lighthouseAgenticChecklist: {
      label: string;
      passed: boolean;
      note: string;
    }[];
  };
  acpReadiness: {
    hasCatalogFeedSignal: boolean;
    hasReturnPolicySignal: boolean;
    hasShippingPolicySignal: boolean;
    guestCheckoutLikely: boolean;
    scorePercent: number;
  };
  arsBreakdown: {
    crawlerAccess: number; // max 20
    noJsContent: number; // max 20
    structuredData: number; // max 15
    taskSuccess: number; // max 30
    frictionAndSpeed: number; // max 15
    total: number; // 0-100
  };
  issues: StaticAuditIssue[];
}

export interface AgentTraceStep {
  stepNumber: number;
  action: 'navigate' | 'locate' | 'click' | 'type' | 'extract' | 'wait' | 'assert';
  target: string;
  selector: string;
  status: 'ok' | 'warning' | 'failed';
  durationMs: number;
  httpStatus?: number;
  consoleError?: string;
  domNote: string;
  mockViewportLabel: string;
}

export interface AgentTaskRun {
  id: string;
  scenarioCode: 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'T6' | 'CUSTOM';
  title: string;
  goal: string;
  targetUrl?: string;
  isLive?: boolean;
  profile: 'desktop-chromium' | 'mobile-viewport' | 'claude-agent-ua';
  success: boolean;
  stepsTaken: number;
  totalDurationMs: number;
  estimatedCostUsd: number;
  failureReason?: string;
  competitorComparison: {
    name: string;
    success: boolean;
    steps: number;
    durationMs: number;
  }[];
  steps: AgentTraceStep[];
}

export interface CrawlerLogEntry {
  timestamp: string;
  ip: string;
  userAgent: string;
  botId: string;
  botVendor: string;
  botCategory: BotCategory | 'human-referral' | 'other';
  verifiedIp: boolean;
  path: string;
  status: number;
  bytes: number;
  format: 'html' | 'markdown' | 'txt' | 'json' | 'other';
}

export interface ActionTaskItem {
  id: string;
  title: string;
  pillar: 'GEO/AEO' | 'Agentic AX' | 'Crawler';
  impact: 'High' | 'Medium' | 'Low';
  effort: 'Low' | 'Medium' | 'High';
  thisWeek: boolean;
  done: boolean;
  description: string;
}
