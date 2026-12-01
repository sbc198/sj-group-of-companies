import { ArrowRight, Moon, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GENERATED_IMAGES } from '../../data/seedCatalog';
import { PageRoute } from '../../types/sj';

interface HeroSectionProps {
  headline: string;
  subheadline: string;
  ctaLabel: string;
  onCtaClick: () => void;
  secondaryLinks?: Array<{ label: string; route: PageRoute }>;
}

const EXECUTIVE_METRICS = [
  { label: 'Operating Divisions', value: '04', detail: 'FinTech · AI · Commerce · Advisory' },
  { label: 'Annual Settlement Volume', value: '₹480Cr+', detail: 'Audited Sandbox & B2B Rails' },
  { label: 'Enterprise Clients', value: '1,420', detail: 'Across 18 Indian States' },
  { label: 'Platform Availability', value: '99.98%', detail: 'Multi-Region Telemetry' },
];

export function HeroSection({
  headline,
  subheadline,
  ctaLabel,
  onCtaClick,
  secondaryLinks = [],
}: HeroSectionProps) {
  const { setRoute, theme, toggleTheme } = useApp();

  return (
    <section className="bg-white dark:bg-[#071122] border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        {/* Sub-bar utility: Trust marker + Theme switch (outside Top Bar Contract) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="text-[#000080] dark:text-[#FFD700] font-semibold">SJ GROUP OF COMPANIES</span>
            <span aria-hidden="true">·</span>
            <span>ISO 27001 Aligned</span>
            <span aria-hidden="true">·</span>
            <span>DPDP & RBI Sandbox Ready</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'light' ? (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Dark Mode</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>Light Mode</span>
              </>
            )}
          </button>
        </div>

        {/* Asymmetric 2-column split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12] [text-wrap:balance]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                {headline}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {subheadline}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onCtaClick}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#000080] dark:bg-[#FFD700] text-white dark:text-[#071122] font-semibold text-sm hover:bg-[#0B1D3A] dark:hover:bg-[#C9A227] transition-colors whitespace-nowrap"
                >
                  <span>{ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('products')}
                  className="inline-flex items-center px-5 py-3 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium text-sm hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap"
                >
                  Browse E-Commerce Store
                </button>
              </div>
            </div>

            {secondaryLinks.length > 0 && (
              <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                {secondaryLinks.map((link) => (
                  <button
                    key={link.route}
                    type="button"
                    onClick={() => setRoute(link.route)}
                    className="hover:text-[#000080] dark:hover:text-[#FFD700] transition-colors whitespace-nowrap"
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] lg:min-h-[400px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0B1D3A]">
              <img
                src={GENERATED_IMAGES.heroHq}
                alt="SJ GROUP OF COMPANIES corporate headquarters at dusk"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071122]/80 via-[#071122]/20 to-transparent flex items-end p-6">
                <div className="text-white">
                  <p className="text-xs font-medium text-[#FFD700]">Mumbai · Bengaluru · Gurugram</p>
                  <p className="text-sm sm:text-base font-semibold mt-1">
                    Unified Digital Infrastructure for Commerce, FinTech & Enterprise AI
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column executive KPI strip below hero split */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
          {EXECUTIVE_METRICS.map((metric) => (
            <div key={metric.label} className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{metric.label}</p>
              <p className="mt-1.5 text-2xl font-display font-bold text-[#000080] dark:text-[#FFD700] tabular-nums">
                {metric.value}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{metric.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
