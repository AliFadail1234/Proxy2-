export type ProxyProtocol = 'faketls' | 'secure' | 'classic';

export type ProxyOrigin =
  | '0xradikal-fast'
  | '0xradikal-faketls'
  | '0xradikal-resilient'
  | '0xradikal-stable'
  | 'aliilapro'
  | 'tgscope-direct'
  | 'tgscope-import'
  | 'manual-import';

export interface ProxyItem {
  id: string;
  server: string;
  port: number;
  secret: string;
  type: ProxyProtocol;
  country: string;
  rttMs: number | null;
  livePingMs?: number | null;
  liveReachable?: boolean | null;
  lastProbedAt?: string | null;
  uptime: number | null;
  checks: number;
  score: number;
  source: ProxyOrigin;
  tgUrl: string;
  tmeUrl: string;
  pinned?: boolean;
  excluded?: boolean;
  fetchedAt: string;
  lastPublishedAt?: string | null;
}

export interface ProxySourceStatus {
  id: string;
  name: string;
  url: string;
  status: 'ok' | 'blocked' | 'error';
  count: number;
  lastCheckedAt: string | null;
  note: string;
}

export type FilterPreset = 'best-iraq' | 'faketls' | 'fast' | 'resilient' | 'stable' | 'all';

export interface AppConfig {
  botToken: string;
  botUsername: string;
  botFirstName: string;
  channelId: string;
  channelTitle: string;
  channelUsername: string;
  autoPublishEnabled: boolean;
  timezone: string;
  scheduleTimes: string[]; // HH:mm in configured timezone
  proxiesPerPost: number;
  filterPreset: FilterPreset;
  preferredCountries: string[];
  avoidRecentlyPublished: boolean;
  disableWebPreview: boolean;
  includeInlineButtons: boolean;
  inlineButtonColumns: 1 | 2;
  inlineButtonLabel: string;
  templateHeader: string;
  templateItem: string;
  templateFooter: string;
  customTag: string;
}

export interface PublicConfig extends Omit<AppConfig, 'botToken'> {
  botTokenConfigured: boolean;
  botTokenMasked: string;
  botTokenFromEnv: boolean;
  channelFromEnv: boolean;
}

export interface PublishLogEntry {
  id: string;
  timestamp: string;
  trigger: 'auto' | 'manual' | 'test';
  channelId: string;
  channelTitle: string;
  proxyCount: number;
  status: 'sent' | 'failed';
  messageId?: number;
  messageUrl?: string;
  error?: string;
  renderedPreview: string;
  proxyIds: string[];
}

export interface DashboardPayload {
  config: PublicConfig;
  proxies: ProxyItem[];
  sources: ProxySourceStatus[];
  history: PublishLogEntry[];
  lastFetchedAt: string | null;
  serverTimeIso: string;
  nextScheduledAt: string | null;
  nextScheduledLocalLabel: string | null;
}

export interface ProbeResult {
  id: string;
  reachable: boolean;
  pingMs: number | null;
  checkedAt: string;
  error?: string;
}

export type NavSection =
  | 'overview'
  | 'template'
  | 'connection'
  | 'sources'
  | 'automation'
  | 'history';
