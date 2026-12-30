import React, { useMemo, useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { AppConfig, PublicConfig } from '../types';
import {
  generateGitHubWorkflowYaml,
  generateStandalonePublishScript,
} from '../lib/template';

interface AutomationExportViewProps {
  config: PublicConfig;
  onCopy: (text: string, label: string) => void;
}

export const AutomationExportView: React.FC<AutomationExportViewProps> = ({
  config,
  onCopy,
}) => {
  const [activeFile, setActiveFile] = useState<'workflow' | 'script'>('workflow');

  const fullConfigForExport: AppConfig = useMemo(
    () => ({
      ...config,
      botToken: '', // Never embed secrets into generated files
    }),
    [config]
  );

  const workflowYaml = useMemo(
    () => generateGitHubWorkflowYaml(fullConfigForExport),
    [fullConfigForExport]
  );
  const publishScript = useMemo(
    () => generateStandalonePublishScript(fullConfigForExport),
    [fullConfigForExport]
  );

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          تشغيل مجاني دائم 24/7 بدون ما تفتح التطبيق أو حاسوبك
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          حتى تضمن نشر البروكسيات يومياً في قناتك مجاناً وبشكل لا يتوقف أبداً حتى عند إغلاق
          المتصفح، يولّد لك هذا القسم ملفين جاهزين مطابِقَين لقالبك ومواعيدك لتشغيلهما مجاناً عبر{' '}
          <strong className="font-semibold text-slate-900 dark:text-slate-100">
            GitHub Actions
          </strong>
          . لا يتم تضمين رمز البوت داخل الملفات لحمايتك، بل يُضاف كـ Secret آمن داخل GitHub فقط.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 md:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
          <div>
            <div className="font-mono text-xs font-medium text-sky-700 dark:text-sky-400">01</div>
            <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
              أنشئ مستودعاً خاصاً
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              سجّل مجاناً في GitHub وأنشئ مستودعاً جديداً (Private) باسم مثل proxy-publisher.
            </p>
          </div>
          <div>
            <div className="font-mono text-xs font-medium text-sky-700 dark:text-sky-400">02</div>
            <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
              أضف الملفين بالأسفل
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              ضع <span dir="ltr" className="font-mono">.github/workflows/daily-proxies.yml</span>{' '}
              و <span dir="ltr" className="font-mono">scripts/publish.mjs</span>.
            </p>
          </div>
          <div>
            <div className="font-mono text-xs font-medium text-sky-700 dark:text-sky-400">03</div>
            <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
              أضف الأسرار الآمنة
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              من Settings ← Secrets ← Actions أضف <span dir="ltr" className="font-mono">TELEGRAM_BOT_TOKEN</span>{' '}
              و <span dir="ltr" className="font-mono">TELEGRAM_CHANNEL_ID</span>.
            </p>
          </div>
          <div>
            <div className="font-mono text-xs font-medium text-sky-700 dark:text-sky-400">04</div>
            <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
              يعمل يومياً تلقائياً
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              بمجرد الحفظ سيجلب GitHub أفضل البروكسيات وينشرها في قناتك يومياً في الموعد المحدد مجاناً.
            </p>
          </div>
        </div>
      </section>

      {/* Code Viewer & Downloader */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:px-5 dark:border-slate-800">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setActiveFile('workflow')}
              dir="ltr"
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                activeFile === 'workflow'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              daily-proxies.yml
            </button>
            <button
              type="button"
              onClick={() => setActiveFile('script')}
              dir="ltr"
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                activeFile === 'script'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              publish.mjs
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onCopy(
                  activeFile === 'workflow' ? workflowYaml : publishScript,
                  activeFile === 'workflow' ? 'تم نسخ ملف الجدولة YAML' : 'تم نسخ سكربت النشر'
                )
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>نسخ</span>
            </button>

            <button
              type="button"
              onClick={() =>
                activeFile === 'workflow'
                  ? downloadFile('daily-proxies.yml', workflowYaml, 'text/yaml;charset=utf-8')
                  : downloadFile('publish.mjs', publishScript, 'text/javascript;charset=utf-8')
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 text-xs font-medium text-white hover:bg-sky-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>تنزيل الملف</span>
            </button>
          </div>
        </div>

        <div className="max-h-[480px] overflow-auto bg-slate-950 p-4 text-left" dir="ltr">
          <pre className="font-mono text-xs leading-relaxed text-slate-200">
            <code>{activeFile === 'workflow' ? workflowYaml : publishScript}</code>
          </pre>
        </div>
      </section>
    </div>
  );
};
