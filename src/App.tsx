import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import {
  DashboardPayload,
  NavSection,
  ProxyItem,
  PublicConfig,
} from './types';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import { TemplateStudioView } from './components/TemplateStudioView';
import { ConnectionScheduleView } from './components/ConnectionScheduleView';
import { SourcesImportView } from './components/SourcesImportView';
import { AutomationExportView } from './components/AutomationExportView';
import { HistoryView } from './components/HistoryView';
import { TEMPLATE_PRESETS } from './lib/template';

interface ToastMessage {
  id: number;
  kind: 'success' | 'error';
  text: string;
}

const FALLBACK_CONFIG: PublicConfig = {
  botTokenConfigured: false,
  botTokenMasked: '',
  botTokenFromEnv: false,
  channelFromEnv: false,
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
  includeInlineButtons: TEMPLATE_PRESETS[0].includeButtons,
  inlineButtonColumns: TEMPLATE_PRESETS[0].columns,
  inlineButtonLabel: TEMPLATE_PRESETS[0].buttonLabel,
  templateHeader: TEMPLATE_PRESETS[0].header,
  templateItem: TEMPLATE_PRESETS[0].item,
  templateFooter: TEMPLATE_PRESETS[0].footer,
  customTag: '#بروكسي_العراق #تلغرام #Telegram #MTProto #Iraq',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('sair_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [dashboard, setDashboard] = useState<DashboardPayload>({
    config: FALLBACK_CONFIG,
    proxies: [],
    sources: [],
    history: [],
    lastFetchedAt: null,
    serverTimeIso: new Date().toISOString(),
    nextScheduledAt: null,
    nextScheduledLocalLabel: null,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [testing, setTesting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [probingIds, setProbingIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((kind: 'success' | 'error', text: string) => {
    const id = Date.now();
    setToast({ id, kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 4500);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem('sair_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
  }, [darkMode]);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as DashboardPayload;
      setDashboard(data);
    } catch (err) {
      showToast('error', `تعذر تحميل البيانات: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchDashboard();
    // Auto-check server state once after initial boot fetch finishes
    const timer = window.setTimeout(fetchDashboard, 3500);
    return () => window.clearTimeout(timer);
  }, [fetchDashboard]);

  const handleRefreshProxies = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/proxies/refresh', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر تحديث القائمة');
      setDashboard(data as DashboardPayload);
      showToast('success', `تم تحديث القائمة (${(data as DashboardPayload).proxies.length} بروكسي جاهز)`);
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSaveConfig = async (patch: Partial<PublicConfig>) => {
    setSaving(true);
    try {
      const res = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر حفظ الإعدادات');
      setDashboard(data as DashboardPayload);
      showToast('success', 'تم حفظ الإعدادات بنجاح');
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleConnectTelegram = async (botToken: string, channelId: string) => {
    setConnecting(true);
    try {
      const res = await fetch('/api/telegram/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botToken, channelId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل التحقق من البوت أو القناة');
      setDashboard(data.dashboard as DashboardPayload);
      showToast('success', 'تم التحقق من البوت والقناة وحفظ الربط بنجاح');
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectTelegram = async () => {
    try {
      const res = await fetch('/api/telegram/disconnect', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر فصل البوت');
      setDashboard(data as DashboardPayload);
      showToast('success', 'تم فصل البوت وحذف الرمز المحفوظ');
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const handlePublish = async (trigger: 'manual' | 'test') => {
    if (trigger === 'test') setTesting(true);
    else setPublishing(true);

    try {
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trigger }),
      });
      const data = await res.json();
      if (data.dashboard) setDashboard(data.dashboard as DashboardPayload);
      if (!res.ok) throw new Error(data.error || 'تعذر النشر إلى القناة');
      showToast(
        'success',
        trigger === 'test'
          ? 'تم إرسال المنشور الاختباري إلى قناتك بنجاح'
          : 'تم نشر البروكسيات في قناتك بنجاح'
      );
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setTesting(false);
      setPublishing(false);
    }
  };

  const handleImport = async (rawText: string, source: 'tgscope-import' | 'manual-import') => {
    setImporting(true);
    try {
      const res = await fetch('/api/proxies/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText, source }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر استخراج الروابط');
      setDashboard(data.dashboard as DashboardPayload);
      showToast(
        'success',
        `تم استخراج ${data.totalFound} رابط (جديد: ${data.added}، محدَّث: ${data.updated}) وتثبيتها للنشر`
      );
      setActiveSection('overview');
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setImporting(false);
    }
  };

  const handleProbe = async (id: string) => {
    setProbingIds((prev) => new Set(prev).add(id));
    try {
      const res = await fetch(`/api/proxies/${encodeURIComponent(id)}/probe`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل فحص البروكسي');
      setDashboard(data.dashboard as DashboardPayload);
      if (data.result?.reachable) {
        showToast('success', `البروكسي يستجيب خلال ${data.result.pingMs}ms`);
      } else {
        showToast('error', `تعذر الوصول للبروكسي (${data.result?.error || 'غير متصل'})`);
      }
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setProbingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleTogglePin = async (proxy: ProxyItem) => {
    try {
      const res = await fetch(`/api/proxies/${encodeURIComponent(proxy.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinned: !proxy.pinned }),
      });
      if (!res.ok) throw new Error('تعذر تحديث حالة التثبيت');
      setDashboard((await res.json()) as DashboardPayload);
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const handleToggleExclude = async (proxy: ProxyItem) => {
    try {
      const res = await fetch(`/api/proxies/${encodeURIComponent(proxy.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ excluded: !proxy.excluded }),
      });
      if (!res.ok) throw new Error('تعذر تحديث حالة الاستبعاد');
      setDashboard((await res.json()) as DashboardPayload);
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const handleClearHistory = async () => {
    try {
      const res = await fetch('/api/history', { method: 'DELETE' });
      if (!res.ok) throw new Error('تعذر مسح السجل');
      setDashboard((await res.json()) as DashboardPayload);
      showToast('success', 'تم مسح سجل النشر');
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('success', label);
    } catch {
      showToast('error', 'تعذر النسخ تلقائياً، يرجى النسخ يدوياً');
    }
  };

  const canPublish = dashboard.config.botTokenConfigured && Boolean(dashboard.config.channelId);

  return (
    <div dir="rtl" className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        config={dashboard.config}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        historyCount={dashboard.history.length}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeSection={activeSection}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onRefresh={handleRefreshProxies}
          onTestPublish={() => handlePublish('test')}
          onPublishNow={() => handlePublish('manual')}
          refreshing={refreshing}
          testing={testing}
          publishing={publishing}
          canPublish={canPublish}
        />

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeSection === 'overview' && (
            <OverviewView
              config={dashboard.config}
              proxies={dashboard.proxies}
              lastFetchedAt={dashboard.lastFetchedAt}
              nextScheduledLocalLabel={dashboard.nextScheduledLocalLabel}
              loading={loading}
              probingIds={probingIds}
              onProbe={handleProbe}
              onTogglePin={handleTogglePin}
              onToggleExclude={handleToggleExclude}
              onNavigate={setActiveSection}
              onCopy={handleCopy}
            />
          )}

          {activeSection === 'template' && (
            <TemplateStudioView
              config={dashboard.config}
              proxies={dashboard.proxies}
              saving={saving}
              onSaveConfig={handleSaveConfig}
            />
          )}

          {activeSection === 'connection' && (
            <ConnectionScheduleView
              config={dashboard.config}
              saving={saving}
              connecting={connecting}
              testing={testing}
              onConnect={handleConnectTelegram}
              onDisconnect={handleDisconnectTelegram}
              onTestPublish={() => handlePublish('test')}
              onSaveConfig={handleSaveConfig}
              onOpenTemplate={() => setActiveSection('template')}
            />
          )}

          {activeSection === 'sources' && (
            <SourcesImportView
              sources={dashboard.sources}
              importing={importing}
              onImport={handleImport}
            />
          )}

          {activeSection === 'automation' && (
            <AutomationExportView config={dashboard.config} onCopy={handleCopy} />
          )}

          {activeSection === 'history' && (
            <HistoryView history={dashboard.history} onClearHistory={handleClearHistory} />
          )}
        </main>
      </div>

      {/* Inline Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-5 z-50 flex max-w-md items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.kind === 'success'
              ? 'border-emerald-200 bg-white text-emerald-900 dark:border-emerald-900 dark:bg-slate-900 dark:text-emerald-200'
              : 'border-red-200 bg-white text-red-900 dark:border-red-900 dark:bg-slate-900 dark:text-red-200'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          )}
          <span className="leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="إغلاق التنبيه"
            className="mr-1 shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
