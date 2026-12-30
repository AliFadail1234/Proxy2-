import React from 'react';
import {
  Clock,
  FileCode2,
  History,
  LayoutDashboard,
  Link2,
  Moon,
  Radio,
  Send,
  Sun,
  X,
} from 'lucide-react';
import { NavSection, PublicConfig } from '../types';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  config: PublicConfig;
  darkMode: boolean;
  onToggleDark: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  historyCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'لوحة التحكم', icon: LayoutDashboard },
  { id: 'template', label: 'القالب والمعاينة', icon: Send },
  { id: 'connection', label: 'الربط والجدولة', icon: Link2 },
  { id: 'sources', label: 'المصادر والاستيراد', icon: Radio },
  { id: 'automation', label: 'التشغيل 24/7', icon: FileCode2 },
  { id: 'history', label: 'سجل النشر', icon: History },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelect,
  config,
  darkMode,
  onToggleDark,
  mobileOpen,
  onCloseMobile,
  historyCount,
}) => {
  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 dark:bg-slate-900">
      <div>
        {/* Brand Wordmark */}
        <div className="mb-7 flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white">
              <Send className="h-4 w-4 -rotate-45" />
            </div>
            <span className="whitespace-nowrap text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
              سَير بروكسي
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="إغلاق القائمة"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  onCloseMobile();
                }}
                className={`flex min-h-[42px] w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'history' && historyCount > 0 && (
                  <span className="font-mono text-xs text-slate-400 tabular-nums dark:text-slate-500">
                    {historyCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Connection Summary & Theme Switch */}
      <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <div className="px-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          <div className="font-medium text-slate-800 dark:text-slate-200">
            {config.botTokenConfigured ? (
              <span dir="ltr">@{config.botUsername || 'bot'}</span>
            ) : (
              'غير مربوط ببوت'
            )}
          </div>
          <div className="mt-0.5 truncate">
            {config.channelId
              ? `${config.channelTitle || config.channelId}`
              : 'لم تُحدد قناة بعد'}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11.5px]">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>
              {config.autoPublishEnabled ? 'الجدولة مفعّلة' : 'الجدولة متوقفة'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleDark}
          className="flex min-h-[40px] w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <span>{darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Right Sidebar */}
      <aside className="hidden w-[252px] shrink-0 border-l border-slate-200 lg:block dark:border-slate-800">
        <div className="sticky top-0 h-screen">{sidebarBody}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[264px] border-l border-slate-200 shadow-xl dark:border-slate-800">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
};
