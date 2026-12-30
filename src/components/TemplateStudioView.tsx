import React, { useEffect, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import {
  ProxyItem,
  PublicConfig,
} from '../types';
import {
  renderTelegramPost,
  selectProxiesForPublish,
  TEMPLATE_PRESETS,
  TEMPLATE_VARIABLES,
} from '../lib/template';
import { TelegramPreview } from './TelegramPreview';

interface TemplateStudioViewProps {
  config: PublicConfig;
  proxies: ProxyItem[];
  saving: boolean;
  onSaveConfig: (patch: Partial<PublicConfig>) => Promise<void>;
}

type ActiveField = 'templateHeader' | 'templateItem' | 'templateFooter' | 'inlineButtonLabel';

export const TemplateStudioView: React.FC<TemplateStudioViewProps> = ({
  config,
  proxies,
  saving,
  onSaveConfig,
}) => {
  const [templateHeader, setTemplateHeader] = useState(config.templateHeader);
  const [templateItem, setTemplateItem] = useState(config.templateItem);
  const [templateFooter, setTemplateFooter] = useState(config.templateFooter);
  const [customTag, setCustomTag] = useState(config.customTag);
  const [includeInlineButtons, setIncludeInlineButtons] = useState(config.includeInlineButtons);
  const [inlineButtonColumns, setInlineButtonColumns] = useState<1 | 2>(config.inlineButtonColumns);
  const [inlineButtonLabel, setInlineButtonLabel] = useState(config.inlineButtonLabel);
  const [disableWebPreview, setDisableWebPreview] = useState(config.disableWebPreview);
  const [activeField, setActiveField] = useState<ActiveField>('templateItem');

  useEffect(() => {
    setTemplateHeader(config.templateHeader);
    setTemplateItem(config.templateItem);
    setTemplateFooter(config.templateFooter);
    setCustomTag(config.customTag);
    setIncludeInlineButtons(config.includeInlineButtons);
    setInlineButtonColumns(config.inlineButtonColumns);
    setInlineButtonLabel(config.inlineButtonLabel);
    setDisableWebPreview(config.disableWebPreview);
  }, [
    config.templateHeader,
    config.templateItem,
    config.templateFooter,
    config.customTag,
    config.includeInlineButtons,
    config.inlineButtonColumns,
    config.inlineButtonLabel,
    config.disableWebPreview,
  ]);

  const previewProxies = useMemo(() => {
    const selected = selectProxiesForPublish(proxies, config);
    if (selected.length > 0) return selected;
    // Minimal example structure strictly for visual template preview when list is still loading
    return [];
  }, [proxies, config]);

  const rendered = useMemo(() => {
    return renderTelegramPost(
      {
        templateHeader,
        templateItem,
        templateFooter,
        inlineButtonLabel,
        inlineButtonColumns,
        includeInlineButtons,
        channelUsername: config.channelUsername,
        channelId: config.channelId,
        customTag,
        timezone: config.timezone,
      },
      previewProxies
    );
  }, [
    templateHeader,
    templateItem,
    templateFooter,
    inlineButtonLabel,
    inlineButtonColumns,
    includeInlineButtons,
    config.channelUsername,
    config.channelId,
    config.timezone,
    customTag,
    previewProxies,
  ]);

  const insertToken = (token: string) => {
    const append = (val: string) => (val ? `${val} ${token}` : token);
    if (activeField === 'templateHeader') setTemplateHeader(append);
    else if (activeField === 'templateItem') setTemplateItem(append);
    else if (activeField === 'templateFooter') setTemplateFooter(append);
    else setInlineButtonLabel(append);
  };

  const applyPreset = (presetId: string) => {
    const preset = TEMPLATE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setTemplateHeader(preset.header);
    setTemplateItem(preset.item);
    setTemplateFooter(preset.footer);
    setInlineButtonLabel(preset.buttonLabel);
    setIncludeInlineButtons(preset.includeButtons);
    setInlineButtonColumns(preset.columns);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveConfig({
      templateHeader,
      templateItem,
      templateFooter,
      customTag,
      includeInlineButtons,
      inlineButtonColumns,
      inlineButtonLabel,
      disableWebPreview,
    });
  };

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Editor Column */}
      <div className="space-y-6 xl:col-span-7">
        {/* Preset Selector */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            قوالب جاهزة
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            اختر قالباً كنقطة بداية ثم عدّل النصوص والأزرار كما يناسب قناتك.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {TEMPLATE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className="rounded-lg border border-slate-200 p-3 text-right transition-colors hover:border-sky-400 hover:bg-sky-50/40 dark:border-slate-700 dark:hover:border-sky-500 dark:hover:bg-sky-950/30"
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {preset.name}
                </div>
                <div className="mt-1 text-[11.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {preset.description}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Template Fields */}
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              متغيرات ديناميكية
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              اضغط داخل أحد الحقول بالأسفل ثم انقر أي متغير لإدراجه تلقائياً.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {TEMPLATE_VARIABLES.map((v) => (
                <button
                  key={v.token}
                  type="button"
                  onClick={() => insertToken(v.token)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:text-sky-300"
                >
                  <span>{v.label}</span>
                  <span dir="ltr" className="font-mono text-[11px] text-slate-400">
                    {v.token}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div>
              <label
                htmlFor="tpl-header"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                مقدمة الرسالة (يدعم وسوم Telegram HTML مثل &lt;b&gt; و &lt;code&gt;)
              </label>
              <textarea
                id="tpl-header"
                rows={3}
                value={templateHeader}
                onFocus={() => setActiveField('templateHeader')}
                onChange={(e) => setTemplateHeader(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="tpl-item"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                قالب كل بروكسي داخل القائمة (يتكرر لكل بروكسي مختار)
              </label>
              <textarea
                id="tpl-item"
                rows={3}
                value={templateItem}
                onFocus={() => setActiveField('templateItem')}
                onChange={(e) => setTemplateItem(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="tpl-footer"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                خاتمة الرسالة
              </label>
              <textarea
                id="tpl-footer"
                rows={2}
                value={templateFooter}
                onFocus={() => setActiveField('templateFooter')}
                onChange={(e) => setTemplateFooter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="tpl-tag"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  وسوم مخصصة ({'{tag}'})
                </label>
                <input
                  id="tpl-tag"
                  type="text"
                  value={customTag}
                  onChange={(e) => setCustomTag(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="tpl-btn-label"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  نص زر الاتصال المباشر
                </label>
                <input
                  id="tpl-btn-label"
                  type="text"
                  value={inlineButtonLabel}
                  onFocus={() => setActiveField('inlineButtonLabel')}
                  onChange={(e) => setInlineButtonLabel(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-5">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={includeInlineButtons}
                    onChange={(e) => setIncludeInlineButtons(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span>إرفاق أزرار اتصال أسفل المنشور</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={disableWebPreview}
                    onChange={(e) => setDisableWebPreview(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span>تعطيل معاينة الروابط</span>
                </label>
              </div>

              {includeInlineButtons && (
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setInlineButtonColumns(1)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      inlineButtonColumns === 1
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-500'
                    }`}
                  >
                    عمود واحد
                  </button>
                  <button
                    type="button"
                    onClick={() => setInlineButtonColumns(2)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      inlineButtonColumns === 2
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-500'
                    }`}
                  >
                    عمودان
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {rendered.text.length} / 4096 حرف
            </span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'جارٍ الحفظ...' : 'حفظ القالب'}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Live Preview Column */}
      <div className="xl:col-span-5">
        <div className="sticky top-20 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              معاينة المنشور في القناة
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {previewProxies.length > 0
                ? `${previewProxies.length} بروكسيات حقيقية`
                : 'لا توجد بروكسيات محمّلة'}
            </span>
          </div>

          <TelegramPreview
            channelTitle={config.channelTitle}
            channelUsername={config.channelUsername || config.channelId}
            text={rendered.text}
            inlineKeyboard={rendered.inlineKeyboard}
            timestampLabel={config.scheduleTimes[0] || '09:00'}
          />
        </div>
      </div>
    </form>
  );
};
