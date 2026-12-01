import React from 'react';
import { LogOut, Moon, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SJLogo } from '../SJLogo';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
}

interface SidebarProps {
  title: string;
  subtitle: string;
  items: SidebarNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  footerActions?: React.ReactNode;
}

export function Sidebar({
  title,
  subtitle,
  items,
  activeTab,
  onSelectTab,
  footerActions,
}: SidebarProps) {
  const { currentUser, theme, toggleTheme, logout, setRoute } = useApp();

  return (
    <aside className="w-full lg:w-[264px] shrink-0 bg-white dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between">
      <div>
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <button type="button" onClick={() => setRoute('home')} className="text-left">
            <SJLogo />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light or dark mode"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-[#FFD700]" />}
          </button>
        </div>

        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80">
          <p className="text-xs font-medium text-[#C9A227]">{subtitle}</p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mt-0.5">{title}</h2>
        </div>

        <nav aria-label="Dashboard navigation" className="p-3 space-y-1 flex lg:flex-col overflow-x-auto lg:overflow-visible gap-1 lg:gap-0">
          {items.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 lg:w-full ${
                  active
                    ? 'bg-[#000080] text-white dark:bg-[#C9A227] dark:text-[#071122]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && Number(item.badge) > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                      active
                        ? 'bg-white/20 text-white dark:bg-[#071122]/20 dark:text-[#071122]'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        {footerActions}
        {currentUser && (
          <div className="flex items-center justify-between gap-2 pt-2">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                {currentUser.fullName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {currentUser.role.replace('_', ' ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Sign out"
              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
