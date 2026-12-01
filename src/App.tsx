import { ChatbotWidget } from './components/ChatbotWidget';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/layout/Header';
import { SJLogo } from './components/SJLogo';
import { AppProvider, useApp } from './context/AppContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { AuthPages } from './pages/AuthPages';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { EcommerceStore } from './pages/EcommerceStore';
import { PublicWebsite } from './pages/PublicWebsite';
import { PageRoute } from './types/sj';

function Footer() {
  const { setRoute, theme, toggleTheme } = useApp();

  const go = (target: PageRoute) => {
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#071122] text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <SJLogo />
          <p className="mt-3 text-xs text-slate-400 leading-relaxed">
            SJ GROUP OF COMPANIES · Integrated Enterprise Commerce, FinTech Settlement, AI Analytics, and Workforce Infrastructure.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#FFD700] mb-3">Corporate</h3>
          <ul className="space-y-2 text-xs">
            <li><button type="button" onClick={() => go('home')} className="hover:text-white">Home</button></li>
            <li><button type="button" onClick={() => go('about')} className="hover:text-white">About Us</button></li>
            <li><button type="button" onClick={() => go('companies')} className="hover:text-white">Our Companies</button></li>
            <li><button type="button" onClick={() => go('services')} className="hover:text-white">Services</button></li>
            <li><button type="button" onClick={() => go('careers')} className="hover:text-white">Careers</button></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#FFD700] mb-3">Ecosystem</h3>
          <ul className="space-y-2 text-xs">
            <li><button type="button" onClick={() => go('products')} className="hover:text-white">Products & E-Commerce</button></li>
            <li><button type="button" onClick={() => go('payments')} className="hover:text-white">Digital Payments Sandbox</button></li>
            <li><button type="button" onClick={() => go('ai-tech')} className="hover:text-white">AI & Technology Lab</button></li>
            <li><button type="button" onClick={() => go('contact')} className="hover:text-white">Contact Us</button></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#FFD700] mb-3">Portals & Preferences</h3>
          <ul className="space-y-2 text-xs">
            <li><button type="button" onClick={() => go('login')} className="hover:text-white">Customer Login</button></li>
            <li><button type="button" onClick={() => go('register')} className="hover:text-white">Customer Registration</button></li>
            <li><button type="button" onClick={() => go('customer-dashboard')} className="hover:text-white">Customer Dashboard</button></li>
            <li><button type="button" onClick={() => go('admin-dashboard')} className="hover:text-white">Admin Console</button></li>
            <li className="pt-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="px-3 py-1.5 rounded border border-slate-700 text-xs hover:border-[#C9A227] transition-colors"
              >
                Switch to {theme === 'light' ? 'Dark' : 'Light'} Mode
              </button>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800/80 py-4 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-wrap justify-between gap-4 text-xs text-slate-400">
        <span>© {new Date().getFullYear()} SJ GROUP OF COMPANIES. All rights reserved.</span>
        <span>Level 14, BKC Corporate Tower, Mumbai · +91 9036688219 · cshashank165@gmail.com</span>
      </div>
    </footer>
  );
}

function AppShell() {
  const { route, toast } = useApp();
  const isDashboard = route === 'customer-dashboard' || route === 'admin-dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#071122] text-slate-900 dark:text-slate-100">
      {!isDashboard && <Header />}

      {toast && (
        <div
          role="status"
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg border text-xs font-medium shadow-lg max-w-sm ${
            toast.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              : toast.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      <main className="flex-1">
        {(route === 'home' ||
          route === 'about' ||
          route === 'companies' ||
          route === 'services' ||
          route === 'ai-tech' ||
          route === 'payments' ||
          route === 'careers' ||
          route === 'contact') && <PublicWebsite page={route} />}
        {(route === 'products' || route === 'ecommerce') && <EcommerceStore />}
        {(route === 'login' || route === 'register') && <AuthPages mode={route} />}
        {route === 'customer-dashboard' && <CustomerDashboard />}
        {route === 'admin-dashboard' && <AdminDashboard />}
      </main>

      {!isDashboard && <Footer />}
      <ChatbotWidget />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
