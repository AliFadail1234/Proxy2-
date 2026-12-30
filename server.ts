import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  computeProxyScore,
  fetchAllProxies,
  parseProxyLinksFromText,
  probeProxyTcp,
} from './server/scraper';
import {
  getEffectiveBotToken,
  getEffectiveChannelId,
  loadState,
  saveState,
  toPublicConfig,
} from './server/store';
import {
  isValidBotToken,
  isValidChannelId,
  sendChannelPost,
  verifyBot,
  verifyChannel,
} from './server/telegram';
import {
  formatDateTimeInTz,
  renderTelegramPost,
  selectProxiesForPublish,
} from './src/lib/template';
import {
  AppConfig,
  FilterPreset,
  ProxyItem,
  PublishLogEntry,
} from './src/types';

const PORT = Number(process.env.PORT || 3000);
const VALID_PRESETS = new Set<FilterPreset>([
  'best-iraq',
  'faketls',
  'fast',
  'resilient',
  'stable',
  'all',
]);
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function computeNextSchedule(config: AppConfig, now: Date = new Date()): {
  iso: string | null;
  label: string | null;
} {
  if (!config.autoPublishEnabled || config.scheduleTimes.length === 0) {
    return { iso: null, label: null };
  }

  const validTimes = config.scheduleTimes
    .filter((t) => TIME_RE.test(t))
    .sort();
  if (validTimes.length === 0) return { iso: null, label: null };

  const tz = isValidTimezone(config.timezone) ? config.timezone : 'Asia/Baghdad';
  const current = formatDateTimeInTz(now, tz);

  // Check if any scheduled slot is still ahead today
  let chosenTime = validTimes.find((t) => t > current.hhmm);
  let dayOffset = 0;
  if (!chosenTime) {
    chosenTime = validTimes[0];
    dayOffset = 1;
  }

  // Approximate the UTC instant for that local HH:mm in tz
  const [targetH, targetM] = chosenTime.split(':').map(Number);
  const [curH, curM] = current.hhmm.split(':').map(Number);
  let diffMinutes = (targetH * 60 + targetM) - (curH * 60 + curM) + dayOffset * 1440;
  if (diffMinutes <= 0) diffMinutes += 1440;

  const targetDate = new Date(now.getTime() + diffMinutes * 60 * 1000);
  targetDate.setSeconds(0, 0);

  const dayWord = dayOffset === 0 ? 'اليوم' : 'غداً';
  const label = `${dayWord} الساعة ${chosenTime} (${tz === 'Asia/Baghdad' ? 'بغداد' : tz})`;
  return { iso: targetDate.toISOString(), label };
}

function buildDashboardPayload() {
  const state = loadState();
  const next = computeNextSchedule(state.config);
  return {
    config: toPublicConfig(state.config),
    proxies: state.proxies,
    sources: state.sources,
    history: state.history,
    lastFetchedAt: state.lastFetchedAt,
    serverTimeIso: new Date().toISOString(),
    nextScheduledAt: next.iso,
    nextScheduledLocalLabel: next.label,
  };
}

let isFetching = false;
async function runRefreshProxies() {
  if (isFetching) return loadState();
  isFetching = true;
  try {
    const state = loadState();
    const { proxies, sources, fetchedAt } = await fetchAllProxies(state.proxies);
    state.proxies = proxies;
    state.sources = sources;
    state.lastFetchedAt = fetchedAt;
    saveState(state);
    return state;
  } finally {
    isFetching = false;
  }
}

async function executePublish(
  trigger: 'auto' | 'manual' | 'test',
  customProxyIds?: string[]
): Promise<{ ok: boolean; log?: PublishLogEntry; error?: string }> {
  const state = loadState();
  const botToken = getEffectiveBotToken(state.config);
  const channelId = getEffectiveChannelId(state.config);

  if (!botToken) {
    return { ok: false, error: 'لم يتم ربط رمز البوت (Bot Token) بعد.' };
  }
  if (!channelId) {
    return { ok: false, error: 'لم يتم تحديد معرف القناة بعد.' };
  }

  // Refresh if proxy pool is empty before auto publish
  if (state.proxies.length === 0) {
    await runRefreshProxies();
  }

  const freshState = loadState();
  let chosen: ProxyItem[] = [];
  if (Array.isArray(customProxyIds) && customProxyIds.length > 0) {
    const idSet = new Set(customProxyIds);
    chosen = freshState.proxies.filter((p) => idSet.has(p.id));
  } else {
    chosen = selectProxiesForPublish(freshState.proxies, freshState.config);
  }

  if (trigger === 'test') {
    chosen = chosen.slice(0, Math.min(2, chosen.length));
  }

  if (chosen.length === 0) {
    return {
      ok: false,
      error: 'لا توجد بروكسيات متاحة للنشر حالياً. اضغط تحديث البروكسيات أولاً.',
    };
  }

  const now = new Date();
  const rendered = renderTelegramPost(freshState.config, chosen, now);

  const sendRes = await sendChannelPost({
    botToken,
    channelId,
    text: rendered.text,
    disableWebPreview: freshState.config.disableWebPreview,
    inlineKeyboard: rendered.inlineKeyboard,
  });

  const channelUsername =
    freshState.config.channelUsername ||
    (channelId.startsWith('@') ? channelId.slice(1) : '');

  const logEntry: PublishLogEntry = {
    id: crypto.randomUUID(),
    timestamp: now.toISOString(),
    trigger,
    channelId,
    channelTitle: freshState.config.channelTitle || channelId,
    proxyCount: chosen.length,
    status: sendRes.ok ? 'sent' : 'failed',
    messageId: sendRes.ok ? sendRes.result.message_id : undefined,
    messageUrl:
      sendRes.ok && channelUsername
        ? `https://t.me/${channelUsername.replace(/^@/, '')}/${sendRes.result.message_id}`
        : undefined,
    error: sendRes.ok ? undefined : sendRes.error,
    renderedPreview: rendered.text,
    proxyIds: chosen.map((p) => p.id),
  };

  if (sendRes.ok && trigger !== 'test') {
    const publishedSet = new Set(chosen.map((p) => p.id));
    freshState.proxies = freshState.proxies.map((p) =>
      publishedSet.has(p.id) ? { ...p, lastPublishedAt: now.toISOString() } : p
    );
  }

  freshState.history = [logEntry, ...freshState.history].slice(0, 100);
  saveState(freshState);

  if (!sendRes.ok) {
    return { ok: false, log: logEntry, error: sendRes.error };
  }
  return { ok: true, log: logEntry };
}

function startScheduler() {
  setInterval(async () => {
    try {
      const state = loadState();
      if (!state.config.autoPublishEnabled) return;
      if (!getEffectiveBotToken(state.config) || !getEffectiveChannelId(state.config)) return;

      const tz = isValidTimezone(state.config.timezone) ? state.config.timezone : 'Asia/Baghdad';
      const nowParts = formatDateTimeInTz(new Date(), tz);
      if (!state.config.scheduleTimes.includes(nowParts.hhmm)) return;

      if (state.lastSlotExecuted[nowParts.hhmm] === nowParts.dayKey) {
        return; // Already published in this daily time slot
      }

      // Mark slot immediately before awaiting network calls to prevent double publish
      state.lastSlotExecuted[nowParts.hhmm] = nowParts.dayKey;
      saveState(state);

      // Refresh live feed right before scheduled daily publish
      await runRefreshProxies();
      const result = await executePublish('auto');
      console.log(
        `[Scheduler] Auto publish for ${nowParts.hhmm} (${tz}): ${result.ok ? 'SENT' : result.error}`
      );
    } catch (err) {
      console.error('[Scheduler] Unexpected error:', (err as Error).message);
    }
  }, 30_000);
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/dashboard', (_req: Request, res: Response) => {
    res.json(buildDashboardPayload());
  });

  app.post('/api/proxies/refresh', async (_req: Request, res: Response) => {
    try {
      await runRefreshProxies();
      res.json(buildDashboardPayload());
    } catch (err) {
      res.status(500).json({ error: `تعذر تحديث البروكسيات: ${(err as Error).message}` });
    }
  });

  app.post('/api/proxies/import', (req: Request, res: Response) => {
    const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText : '';
    const sourceType = req.body?.source === 'manual-import' ? 'manual-import' : 'tgscope-import';
    if (!rawText.trim()) {
      res.status(400).json({ error: 'يرجى لصق نص أو روابط بروكسي أولاً.' });
      return;
    }

    const parsed = parseProxyLinksFromText(rawText, sourceType);
    if (parsed.length === 0) {
      res.status(400).json({
        error: 'لم يتم العثور على روابط بروكسي صالحة (tg://proxy أو https://t.me/proxy).',
      });
      return;
    }

    const state = loadState();
    const byId = new Map<string, ProxyItem>(state.proxies.map((p) => [p.id, p]));
    let added = 0;
    let updated = 0;

    for (const item of parsed) {
      const existing = byId.get(item.id);
      if (existing) {
        byId.set(item.id, {
          ...existing,
          source: item.source,
          country: existing.country === 'XX' ? item.country : existing.country,
          pinned: true,
        });
        updated++;
      } else {
        byId.set(item.id, { ...item, pinned: true });
        added++;
      }
    }

    state.proxies = Array.from(byId.values()).sort(
      (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.score - a.score
    );
    saveState(state);

    res.json({
      added,
      updated,
      totalFound: parsed.length,
      dashboard: buildDashboardPayload(),
    });
  });

  app.post('/api/proxies/:id/probe', async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const state = loadState();
    const target = state.proxies.find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ error: 'البروكسي غير موجود.' });
      return;
    }

    const result = await probeProxyTcp(target, 3500);
    state.proxies = state.proxies.map((p) => {
      if (p.id !== id) return p;
      const updated: ProxyItem = {
        ...p,
        livePingMs: result.pingMs,
        liveReachable: result.reachable,
        lastProbedAt: result.checkedAt,
      };
      updated.score = computeProxyScore({
        type: updated.type,
        port: updated.port,
        rttMs: updated.rttMs,
        livePingMs: updated.livePingMs,
        uptime: updated.uptime,
        checks: updated.checks,
        source: updated.source,
      });
      return updated;
    });
    saveState(state);

    res.json({ result, dashboard: buildDashboardPayload() });
  });

  app.patch('/api/proxies/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const state = loadState();
    const exists = state.proxies.some((p) => p.id === id);
    if (!exists) {
      res.status(404).json({ error: 'البروكسي غير موجود.' });
      return;
    }

    const pinned = typeof req.body?.pinned === 'boolean' ? req.body.pinned : undefined;
    const excluded = typeof req.body?.excluded === 'boolean' ? req.body.excluded : undefined;

    state.proxies = state.proxies
      .map((p) => {
        if (p.id !== id) return p;
        return {
          ...p,
          ...(pinned !== undefined ? { pinned } : {}),
          ...(excluded !== undefined ? { excluded } : {}),
        };
      })
      .sort(
        (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.score - a.score
      );

    saveState(state);
    res.json(buildDashboardPayload());
  });

  app.delete('/api/proxies/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const state = loadState();
    state.proxies = state.proxies.filter((p) => p.id !== id);
    saveState(state);
    res.json(buildDashboardPayload());
  });

  app.put('/api/config', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const state = loadState();
    const next: AppConfig = { ...state.config };

    if (typeof body.autoPublishEnabled === 'boolean') {
      next.autoPublishEnabled = body.autoPublishEnabled;
    }
    if (typeof body.timezone === 'string' && isValidTimezone(body.timezone)) {
      next.timezone = body.timezone;
    }
    if (Array.isArray(body.scheduleTimes)) {
      const cleanedTimes = Array.from(
        new Set(
          body.scheduleTimes
            .filter((t): t is string => typeof t === 'string')
            .map((t) => t.trim())
            .filter((t) => TIME_RE.test(t))
        )
      )
        .sort()
        .slice(0, 6);
      if (cleanedTimes.length > 0) {
        next.scheduleTimes = cleanedTimes;
      }
    }
    if (typeof body.proxiesPerPost === 'number' && Number.isFinite(body.proxiesPerPost)) {
      next.proxiesPerPost = Math.max(1, Math.min(20, Math.round(body.proxiesPerPost)));
    }
    if (typeof body.filterPreset === 'string' && VALID_PRESETS.has(body.filterPreset as FilterPreset)) {
      next.filterPreset = body.filterPreset as FilterPreset;
    }
    if (Array.isArray(body.preferredCountries)) {
      next.preferredCountries = Array.from(
        new Set(
          body.preferredCountries
            .filter((c): c is string => typeof c === 'string')
            .map((c) => c.trim().toUpperCase())
            .filter((c) => /^[A-Z]{2}$/.test(c))
        )
      ).slice(0, 10);
    }
    if (typeof body.avoidRecentlyPublished === 'boolean') {
      next.avoidRecentlyPublished = body.avoidRecentlyPublished;
    }
    if (typeof body.disableWebPreview === 'boolean') {
      next.disableWebPreview = body.disableWebPreview;
    }
    if (typeof body.includeInlineButtons === 'boolean') {
      next.includeInlineButtons = body.includeInlineButtons;
    }
    if (body.inlineButtonColumns === 1 || body.inlineButtonColumns === 2) {
      next.inlineButtonColumns = body.inlineButtonColumns;
    }
    if (typeof body.inlineButtonLabel === 'string') {
      next.inlineButtonLabel = body.inlineButtonLabel.slice(0, 80);
    }
    if (typeof body.templateHeader === 'string') {
      next.templateHeader = body.templateHeader.slice(0, 1000);
    }
    if (typeof body.templateItem === 'string') {
      next.templateItem = body.templateItem.slice(0, 800);
    }
    if (typeof body.templateFooter === 'string') {
      next.templateFooter = body.templateFooter.slice(0, 800);
    }
    if (typeof body.customTag === 'string') {
      next.customTag = body.customTag.slice(0, 120);
    }

    state.config = next;
    saveState(state);
    res.json(buildDashboardPayload());
  });

  app.post('/api/telegram/connect', async (req: Request, res: Response) => {
    const rawToken = typeof req.body?.botToken === 'string' ? req.body.botToken.trim() : '';
    const rawChannel = typeof req.body?.channelId === 'string' ? req.body.channelId.trim() : '';
    const state = loadState();

    const tokenToUse = rawToken || getEffectiveBotToken(state.config);
    const channelToUse = rawChannel || getEffectiveChannelId(state.config);

    if (!tokenToUse || !isValidBotToken(tokenToUse)) {
      res.status(400).json({
        error: 'يرجى إدخال رمز بوت تلكرام صحيح من @BotFather (مثال: 123456789:ABC...).',
      });
      return;
    }

    const botCheck = await verifyBot(tokenToUse);
    if (!botCheck.ok) {
      res.status(400).json({ error: botCheck.error });
      return;
    }

    let channelTitle = state.config.channelTitle;
    let channelUsername = state.config.channelUsername;
    if (channelToUse) {
      if (!isValidChannelId(channelToUse)) {
        res.status(400).json({
          error: 'معرف القناة غير صحيح. استخدم @username أو معرف القناة الرقمي مثل -1001234567890.',
        });
        return;
      }
      const chatCheck = await verifyChannel(tokenToUse, channelToUse);
      if (!chatCheck.ok) {
        res.status(400).json({ error: chatCheck.error });
        return;
      }
      channelTitle = chatCheck.result.title || channelToUse;
      channelUsername = chatCheck.result.username || '';
    }

    if (rawToken) {
      state.config.botToken = rawToken;
    }
    state.config.botUsername = botCheck.result.username || '';
    state.config.botFirstName = botCheck.result.first_name || '';
    if (rawChannel) {
      state.config.channelId = rawChannel;
    }
    state.config.channelTitle = channelTitle;
    state.config.channelUsername = channelUsername;
    saveState(state);

    res.json({
      ok: true,
      bot: botCheck.result,
      dashboard: buildDashboardPayload(),
    });
  });

  app.post('/api/telegram/disconnect', (_req: Request, res: Response) => {
    const state = loadState();
    state.config.botToken = '';
    state.config.botUsername = '';
    state.config.botFirstName = '';
    state.config.channelId = '';
    state.config.channelTitle = '';
    state.config.channelUsername = '';
    state.config.autoPublishEnabled = false;
    saveState(state);
    res.json(buildDashboardPayload());
  });

  app.post('/api/publish', async (req: Request, res: Response) => {
    const trigger = req.body?.trigger === 'test' ? 'test' : 'manual';
    const customProxyIds = Array.isArray(req.body?.proxyIds)
      ? req.body.proxyIds.filter((id: unknown): id is string => typeof id === 'string')
      : undefined;

    const result = await executePublish(trigger, customProxyIds);
    if (!result.ok) {
      res.status(400).json({
        error: result.error || 'تعذر النشر إلى القناة.',
        log: result.log,
        dashboard: buildDashboardPayload(),
      });
      return;
    }

    res.json({
      ok: true,
      log: result.log,
      dashboard: buildDashboardPayload(),
    });
  });

  app.delete('/api/history', (_req: Request, res: Response) => {
    const state = loadState();
    state.history = [];
    saveState(state);
    res.json(buildDashboardPayload());
  });

  // Frontend middleware (Vite in dev, static dist in production)
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sair Proxy server running on http://localhost:${PORT}`);
    // Auto-hydrate bot/channel metadata when credentials are provided via Secrets
    const state = loadState();
    const envToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const envChannel = process.env.TELEGRAM_CHANNEL_ID?.trim();
    if (envToken && (!state.config.botUsername || (envChannel && !state.config.channelTitle))) {
      (async () => {
        const botRes = await verifyBot(envToken);
        if (botRes.ok) {
          state.config.botUsername = botRes.result.username || '';
          state.config.botFirstName = botRes.result.first_name || '';
        }
        if (envChannel) {
          const chatRes = await verifyChannel(envToken, envChannel);
          if (chatRes.ok) {
            state.config.channelTitle = chatRes.result.title || envChannel;
            state.config.channelUsername = chatRes.result.username || '';
          }
        }
        saveState(state);
      })().catch((err) => {
        console.warn('Startup Telegram verify warning:', (err as Error).message);
      });
    }

    // Initial background proxy fetch on boot if empty or stale
    const isStale =
      !state.lastFetchedAt ||
      Date.now() - Date.parse(state.lastFetchedAt) > 2 * 60 * 60 * 1000;
    if (state.proxies.length === 0 || isStale) {
      runRefreshProxies().catch((err) => {
        console.warn('Initial proxy fetch warning:', (err as Error).message);
      });
    }
    startScheduler();
  });
}

createApp().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
