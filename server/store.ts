import fs from 'node:fs';
import path from 'node:path';
import {
  AppConfig,
  ProxyItem,
  ProxySourceStatus,
  PublicConfig,
  PublishLogEntry,
} from '../src/types';
import { TEMPLATE_PRESETS } from '../src/lib/template';

export interface ServerState {
  config: AppConfig;
  proxies: ProxyItem[];
  sources: ProxySourceStatus[];
  history: PublishLogEntry[];
  lastFetchedAt: string | null;
  lastSlotExecuted: Record<string, string>; // "HH:mm" -> "YYYY-MM-DD"
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_PATH = path.resolve(DATA_DIR, 'state.json');

// Verify path stays strictly confined inside DATA_DIR
if (!STATE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid state path configuration.');
}

const DEFAULT_PRESET = TEMPLATE_PRESETS[0];

export function getDefaultConfig(): AppConfig {
  return {
    botToken: '',
    botUsername: '',
    botFirstName: '',
    channelId: '',
    channelTitle: '',
    channelUsername: '',
    autoPublishEnabled: false,
    timezone: 'Asia/Baghdad',
    scheduleTimes: ['09:00', '15:00', '21:00'],
    proxiesPerPost: 1,
    filterPreset: 'best-iraq',
    preferredCountries: ['DE', 'NL', 'FI', 'TR'],
    avoidRecentlyPublished: true,
    disableWebPreview: true,
    includeInlineButtons: DEFAULT_PRESET.includeButtons,
    inlineButtonColumns: DEFAULT_PRESET.columns,
    inlineButtonLabel: DEFAULT_PRESET.buttonLabel,
    templateHeader: DEFAULT_PRESET.header,
    templateItem: DEFAULT_PRESET.item,
    templateFooter: DEFAULT_PRESET.footer,
    customTag: '#بروكسي_العراق #تلغرام #Telegram #MTProto #Iraq',
  };
}

let memoryState: ServerState | null = null;

function createEmptyState(): ServerState {
  return {
    config: getDefaultConfig(),
    proxies: [],
    sources: [],
    history: [],
    lastFetchedAt: null,
    lastSlotExecuted: {},
  };
}

export function loadState(): ServerState {
  if (memoryState) return memoryState;

  try {
    if (fs.existsSync(STATE_PATH)) {
      const raw = fs.readFileSync(STATE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<ServerState>;
      const loadedConfig: AppConfig = {
        ...getDefaultConfig(),
        ...(parsed.config || {}),
      };
      // Upgrade the previous built-in default template if it still contains country/flag placeholders
      if (loadedConfig.templateItem.includes('{flag}') && loadedConfig.templateItem.includes('{country}') && loadedConfig.templateItem.includes('رابط البروكسي #{index}')) {
        loadedConfig.templateItem = DEFAULT_PRESET.item;
        loadedConfig.proxiesPerPost = 1;
        loadedConfig.inlineButtonColumns = 1;
      }
      if (loadedConfig.inlineButtonLabel.includes('{flag}') && loadedConfig.inlineButtonLabel.includes('اتصال #{index}')) {
        loadedConfig.inlineButtonLabel = DEFAULT_PRESET.buttonLabel;
      }

      memoryState = {
        config: loadedConfig,
        proxies: Array.isArray(parsed.proxies) ? parsed.proxies : [],
        sources: Array.isArray(parsed.sources) ? parsed.sources : [],
        history: Array.isArray(parsed.history) ? parsed.history.slice(0, 100) : [],
        lastFetchedAt: typeof parsed.lastFetchedAt === 'string' ? parsed.lastFetchedAt : null,
        lastSlotExecuted:
          parsed.lastSlotExecuted && typeof parsed.lastSlotExecuted === 'object'
            ? parsed.lastSlotExecuted
            : {},
      };
      return memoryState;
    }
  } catch (err) {
    console.warn('Could not read saved state, initializing fresh state:', (err as Error).message);
  }

  memoryState = createEmptyState();
  return memoryState;
}

export function saveState(next: ServerState): void {
  memoryState = next;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    const tmpPath = path.resolve(DATA_DIR, `state.${process.pid}.tmp`);
    if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Invalid temporary state path.');
    }
    const serialized = JSON.stringify(
      {
        ...next,
        // Never persist tokens injected from environment variables onto disk
        config: {
          ...next.config,
          botToken: process.env.TELEGRAM_BOT_TOKEN?.trim()
            ? ''
            : next.config.botToken,
        },
      },
      null,
      2
    );
    fs.writeFileSync(tmpPath, serialized, { encoding: 'utf-8', mode: 0o600 });
    fs.renameSync(tmpPath, STATE_PATH);
  } catch (err) {
    console.warn('Could not persist state to disk:', (err as Error).message);
  }
}

export function getEffectiveBotToken(config: AppConfig): string {
  const envToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (envToken) return envToken;
  return (config.botToken || '').trim();
}

export function getEffectiveChannelId(config: AppConfig): string {
  const envChannel = process.env.TELEGRAM_CHANNEL_ID?.trim();
  if (envChannel) return envChannel;
  return (config.channelId || '').trim();
}

export function maskSecret(token: string): string {
  if (!token) return '';
  if (token.length <= 10) return '••••••';
  return `${token.slice(0, 6)}••••${token.slice(-4)}`;
}

export function toPublicConfig(config: AppConfig): PublicConfig {
  const envToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const envChannel = process.env.TELEGRAM_CHANNEL_ID?.trim() || '';
  const effectiveToken = envToken || config.botToken || '';
  const effectiveChannel = envChannel || config.channelId || '';

  const { botToken: _omitted, ...rest } = config;
  return {
    ...rest,
    channelId: effectiveChannel,
    botTokenConfigured: Boolean(effectiveToken),
    botTokenMasked: maskSecret(effectiveToken),
    botTokenFromEnv: Boolean(envToken),
    channelFromEnv: Boolean(envChannel),
  };
}
