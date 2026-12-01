import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageRoute } from '../../types/sj';
import { SJLogo } from '../SJLogo';

interface NavLinkItem {
  label: string;
  route: PageRoute;
}

const PRIMARY_LINKS: NavLinkItem[] = [
  { label: 'Home', route: 'home' },
  { label: 'Companies', route: 'companies' },
  { label: 'Products', route: 'products' },
  { label: 'Payments', route: 'payments' },
  { label: 'Contact', route: 'contact' },
];

export function Header() {
  const { route, setRoute, currentUser, cart } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (target: PageRoute) => {
    setRoute(target);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const portalTarget: PageRoute = currentUser
    ? currentUser.role === 'admin' || currentUser.role === 'super_admin'
      ? 'admin-dashboard'
      : 'customer-dashboard'
    : 'login';

  const portalLabel = currentUser
    ? currentUser.role === 'admin' || currentUser.role === 'super_admin'
      ? 'Admin Console'
      : 'Client Dashboard'
    : cart.length > 0
      ? `Portal (${cart.reduce((a, b) => a + b.quantity, 0)} Bag)`
      : 'Client Portal';

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#071122]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A227] rounded-md shrink-0"
        >
          <SJLogo />
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {PRIMARY_LINKS.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'border-[#C9A227] text-[#000080] dark:text-[#FFD700] font-semibold'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA + mobile drawer button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(portalTarget)}
            className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] hover:bg-[#0B1D3A] dark:hover:bg-[#FFD700] transition-colors whitespace-nowrap shrink-0"
          >
            {portalLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071122] px-4 py-4 space-y-2">
          {[
            { label: 'Home', route: 'home' as PageRoute },
            { label: 'About Us', route: 'about' as PageRoute },
            { label: 'Our Companies', route: 'companies' as PageRoute },
            { label: 'Services', route: 'services' as PageRoute },
            { label: 'Products & E-Commerce', route: 'products' as PageRoute },
            { label: 'AI & Technology', route: 'ai-tech' as PageRoute },
            { label: 'Digital Payments', route: 'payments' as PageRoute },
            { label: 'Careers', route: 'careers' as PageRoute },
            { label: 'Contact Us', route: 'contact' as PageRoute },
          ].map((link) => (
            <button
              key={link.route}
              type="button"
              onClick={() => handleNav(link.route)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                route === link.route
                  ? 'bg-[#000080] text-white dark:bg-[#C9A227] dark:text-[#071122]'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav(portalTarget)}
            className="w-full mt-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#0B1D3A] dark:bg-[#FFD700] text-white dark:text-[#071122]"
          >
            {portalLabel}
          </button>
        </div>
      )}
    </header>
  );
}
