import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Cpu,
  CreditCard,
  Download,
  FileCode2,
  Globe,
  Shield,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import { HeroSection } from '../components/layout/HeroSection';
import { useApp } from '../context/AppContext';
import { CAREERS_OPENINGS, CORPORATE_DIVISIONS, GENERATED_IMAGES } from '../data/seedCatalog';
import { PageRoute } from '../types/sj';

export function PublicWebsite({ page }: { page: PageRoute }) {
  const { setRoute, products, siteContent, addToCart, submitContactLead, showToast } = useApp();

  // Contact form state
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadDivision, setLeadDivision] = useState('SJ FinTech & Digital Payments');
  const [leadMessage, setLeadMessage] = useState('');
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  // Career application modal
  const [applyingRole, setApplyingRole] = useState<string | null>(null);
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');

  // Digital Payments Sandbox Simulator state
  const [payAmount, setPayAmount] = useState('24990');
  const [payMethod, setPayMethod] = useState('upi_sandbox');
  const [simulateDecline, setSimulateDecline] = useState(false);
  const [sandboxReceipt, setSandboxReceipt] = useState<{
    receiptNumber: string;
    transactionId: string;
    status: string;
    riskScore: number;
    riskLevel: string;
    riskAdvisory: string;
    amount: number;
  } | null>(null);
  const [payLoading, setPayLoading] = useState(false);

  // AI & ML Lab interactive state
  const [fraudAmount, setFraudAmount] = useState('145000');
  const [fraudVelocity, setFraudVelocity] = useState('3');
  const [fraudResult, setFraudResult] = useState<{
    riskScore: number;
    riskLevel: string;
    aiSummary: string;
    recommendedAction: string;
  } | null>(null);
  const [fraudLoading, setFraudLoading] = useState(false);

  const [forecastResult, setForecastResult] = useState<{
    periodGrowthPercent: number;
    slopePerMonth: number;
    forecastNext3: Array<{ horizon: string; predictedRevenue: number; lowerBound: number; upperBound: number }>;
    report: { executiveSummary?: string; keyDrivers?: string[]; strategicActions?: string[] };
  } | null>(null);
  const [forecastLoading, setForecastLoading] = useState(false);

  const [recCategory, setRecCategory] = useState('Payment Terminals');
  const [recBudget, setRecBudget] = useState('60000');
  const [recResult, setRecResult] = useState<{
    recommendations: Array<{ id: string; name: string; price: number; affinityScore: number }>;
    rationale: string;
  } | null>(null);

  const [openApiData, setOpenApiData] = useState<string | null>(null);

  const heroBlock = siteContent.find((s) => s.sectionKey === 'hero') || {
    headline: 'Integrated Commerce, FinTech & AI Infrastructure for Modern Enterprises',
    subheadline:
      'SJ GROUP OF COMPANIES unites regulated digital payment rails, enterprise hardware commerce, and applied machine learning into one resilient operating platform.',
    ctaLabel: 'Open Client Portal',
  };

  const runSandboxPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayLoading(true);
    try {
      const amountNum = Number(payAmount);
      const intentRes = await fetch('/api/payments/create-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: amountNum, currency: 'INR', method: payMethod }),
      });
      const intentData = await intentRes.json();
      if (!intentRes.ok) {
        showToast('error', intentData.error || 'Failed to create payment intent.');
        return;
      }
      const capRes = await fetch('/api/payments/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intentId: intentData.intentId,
          signature: intentData.signature,
          simulateDecline,
          avgAmount: 22000,
          recentTxCount: 1,
        }),
      });
      const capData = await capRes.json();
      if (!capRes.ok) {
        showToast('error', capData.error || 'Sandbox capture failed.');
        return;
      }
      setSandboxReceipt(capData);
      showToast('success', `Sandbox receipt ${capData.receiptNumber} generated.`);
    } finally {
      setPayLoading(false);
    }
  };

  const runFraudCheck = async () => {
    setFraudLoading(true);
    try {
      const res = await fetch('/api/ai/fraud-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(fraudAmount),
          method: 'card_sandbox',
          avgAmount: 24000,
          recentTxCount: Number(fraudVelocity),
          location: 'Mumbai, IN',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Risk analysis failed.');
      } else {
        setFraudResult(data);
      }
    } finally {
      setFraudLoading(false);
    }
  };

  const runSalesForecast = async () => {
    setForecastLoading(true);
    try {
      const res = await fetch('/api/ai/sales-forecast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          series: [420000, 468000, 515000, 502000, 574000, 638000],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Sales forecast failed.');
      } else {
        setForecastResult(data);
      }
    } finally {
      setForecastLoading(false);
    }
  };

  const runRecommendations = async () => {
    const res = await fetch('/api/ai/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: recCategory,
        budgetInr: Number(recBudget),
        products,
      }),
    });
    const data = await res.json();
    if (res.ok) setRecResult(data);
    else showToast('error', data.error || 'Recommendation engine unavailable.');
  };

  const loadOpenApiSpec = async () => {
    const res = await fetch('/api/docs');
    const data = await res.json();
    setOpenApiData(JSON.stringify(data, null, 2));
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitContactLead({
      name: leadName,
      email: leadEmail,
      phone: leadPhone,
      division: leadDivision,
      message: leadMessage,
    });
    setLeadSubmitted(true);
    setLeadName('');
    setLeadEmail('');
    setLeadPhone('');
    setLeadMessage('');
  };

  return (
    <div>
      {/* HOME PAGE */}
      {page === 'home' && (
        <>
          <HeroSection
            headline={heroBlock.headline}
            subheadline={heroBlock.subheadline}
            ctaLabel={heroBlock.ctaLabel || 'Open Client Portal'}
            onCtaClick={() => setRoute('login')}
            secondaryLinks={[
              { label: 'About Us', route: 'about' },
              { label: 'Our Companies', route: 'companies' },
              { label: 'Services', route: 'services' },
              { label: 'AI & Technology', route: 'ai-tech' },
              { label: 'Digital Payments', route: 'payments' },
              { label: 'Careers', route: 'careers' },
            ]}
          />

          {/* Business Divisions Asymmetric Grid */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-medium text-[#C9A227]">OPERATING CONGLOMERATE</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  Four Specialized Divisions Under One Architecture
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRoute('companies')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#000080] dark:text-[#FFD700] hover:underline whitespace-nowrap"
              >
                <span>View All Subsidiaries</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {CORPORATE_DIVISIONS.map((div, idx) => (
                <div
                  key={div.code}
                  className={`${
                    idx === 0 || idx === 3 ? 'lg:col-span-7' : 'lg:col-span-5'
                  } bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col sm:flex-row`}
                >
                  <div className="sm:w-2/5 aspect-[4/3] sm:aspect-auto bg-slate-100 dark:bg-slate-800 shrink-0">
                    <img
                      src={div.image}
                      alt={div.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-[#C9A227]">{div.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{div.focus}</span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-2">
                        {div.name}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                        {div.summary}
                      </p>
                    </div>
                    <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-mono font-medium text-[#000080] dark:text-[#FFD700] tabular-nums">
                      {div.metrics}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Featured Products Strip */}
          <section className="bg-white dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800 py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs font-medium text-[#C9A227]">ENTERPRISE CATALOGUE</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                    Featured Hardware & Software Systems
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setRoute('products')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#000080] dark:text-[#FFD700] hover:underline"
                >
                  <span>Explore Full Catalogue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {products.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.category} · <span className="font-mono">{item.sku}</span>
                        </p>
                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-1.5">
                          {item.name}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5 flex items-center justify-between">
                      <span className="font-display text-lg font-bold text-[#000080] dark:text-[#FFD700] tabular-nums">
                        ₹{item.price.toLocaleString('en-IN')}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCart(item, 1)}
                        className="px-3.5 py-2 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold"
                      >
                        Add to Bag
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Services & Technology Highlight */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6">
                <p className="text-xs font-medium text-[#C9A227]">APPLIED AI & FINTECH RAILS</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1 [text-wrap:balance]">
                  Fraud Risk Indicators, Revenue Forecasting & Mobile-Ready APIs
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                  Every payment captured on SJ Group passes through real-time statistical z-score scoring and server-side AI inspection, treating alerts strictly as risk indicators for analyst review.
                </p>
                <div className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  <div className="flex items-start gap-3">
                    <Shield className="w-4 h-4 text-[#C9A227] mt-1 shrink-0" />
                    <span>Zero CVV, UPI PIN, or banking password persistence across web and mobile endpoints.</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Smartphone className="w-4 h-4 text-[#C9A227] mt-1 shrink-0" />
                    <span>OpenAPI 3.0 REST architecture ready for Flutter Android and iOS companion apps.</span>
                  </div>
                </div>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setRoute('ai-tech')}
                    className="px-5 py-2.5 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold"
                  >
                    Launch AI & ML Lab
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoute('payments')}
                    className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Try Sandbox Payment Gateway
                  </button>
                </div>
              </div>
              <div className="lg:col-span-6">
                <img
                  src={GENERATED_IMAGES.aiDivision}
                  alt="SJ Group AI and Cloud Infrastructure"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[4/3] object-cover rounded-xl border border-slate-200 dark:border-slate-800"
                />
              </div>
            </div>
          </section>
        </>
      )}

      {/* ABOUT US */}
      {page === 'about' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-[#C9A227]">CORPORATE GOVERNANCE & HERITAGE</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mt-2 [text-wrap:balance]">
              Built in India for High-Trust Institutional Scale
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              SJ GROUP OF COMPANIES integrates commercial hardware manufacturing, regulated digital payment gateways, enterprise analytics, and corporate workforce operations into a single accountable organization.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: 'DPDP Act & Privacy First',
                body: 'Explicit user consent, split PII storage boundaries, and strict role-based access enforcement across customer and employee records.',
              },
              {
                title: 'RBI-Aligned Sandbox Discipline',
                body: 'Tokenized payment intents and immutable digital receipts with absolute prohibition on storing CVV, UPI PIN, or banking passwords.',
              },
              {
                title: 'Human-in-the-Loop AI',
                body: 'Automated fraud and anomaly scores operate strictly as advisory risk indicators supporting compliance analysts.',
              },
            ].map((pillar) => (
              <div
                key={pillar.title}
                className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {pillar.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* OUR COMPANIES */}
      {page === 'companies' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <p className="text-xs font-medium text-[#C9A227]">SUBSIDIARY PORTFOLIO</p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mt-1 mb-8">
            Our Companies & Business Divisions
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CORPORATE_DIVISIONS.map((div) => (
              <div
                key={div.code}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
              >
                <img
                  src={div.image}
                  alt={div.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-56 object-cover"
                />
                <div className="p-6">
                  <p className="text-xs font-mono text-[#C9A227]">Division {div.code} · {div.focus}</p>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-1">
                    {div.name}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    {div.summary}
                  </p>
                  <p className="mt-4 text-xs font-mono font-semibold text-[#000080] dark:text-[#FFD700]">
                    {div.metrics}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SERVICES */}
      {page === 'services' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <p className="text-xs font-medium text-[#C9A227]">ENTERPRISE CAPABILITIES</p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mt-1 mb-8">
            Services & Institutional Offerings
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                num: '01',
                title: 'Digital Payment Aggregation & Settlement',
                desc: 'Sandbox and production-ready UPI, tokenized corporate card, and netbanking workflows with automated digital receipts and refund orchestration.',
                icon: <CreditCard className="w-5 h-5 text-[#C9A227]" />,
              },
              {
                num: '02',
                title: 'Applied AI Fraud Scoring & Sales Forecasting',
                desc: 'Statistical anomaly detection, linear-regression revenue projections, and automated executive reporting powered by server-side Gemini AI.',
                icon: <Cpu className="w-5 h-5 text-[#C9A227]" />,
              },
              {
                num: '03',
                title: 'B2B Commerce & Hardware Supply Chain',
                desc: 'End-to-end procurement of POS terminals, edge compute servers, and FIDO2 hardware tokens with real-time fulfillment visibility.',
                icon: <Building2 className="w-5 h-5 text-[#C9A227]" />,
              },
              {
                num: '04',
                title: 'Workforce Governance & Mobile Integration',
                desc: 'Department attendance, payroll administration, audit trails, and OpenAPI-documented REST endpoints for Flutter Android & iOS clients.',
                icon: <Globe className="w-5 h-5 text-[#C9A227]" />,
              },
            ].map((srv) => (
              <div
                key={srv.num}
                className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#C9A227]">{srv.num}.</span>
                  {srv.icon}
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {srv.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{srv.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* DIGITAL PAYMENTS SANDBOX MODULE */}
      {page === 'payments' && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="mb-8">
            <p className="text-xs font-medium text-[#C9A227]">SJ FINTECH SANDBOX</p>
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mt-1">
              Digital Payment Gateway & Receipt Engine
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 max-w-2xl">
              Test compliant payment intent creation, HMAC signature verification, AI risk indicator scoring, and digital receipt issuance. Card CVVs and UPI PINs are never collected or stored.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={runSandboxPayment}
              className="lg:col-span-6 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Sandbox Payment Terminal
              </h2>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Amount (INR)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Payment Method (Tokenized Sandbox)
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  <option value="upi_sandbox">UPI Intent Sandbox</option>
                  <option value="card_sandbox">Tokenized Corporate Card</option>
                  <option value="netbanking_sandbox">Enterprise NetBanking</option>
                  <option value="corporate_invoice">Corporate Settlement Invoice</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={simulateDecline}
                  onChange={(e) => setSimulateDecline(e.target.checked)}
                />
                <span>Simulate gateway decline response (for failure testing)</span>
              </label>

              <button
                type="submit"
                disabled={payLoading}
                className="w-full py-3 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] font-semibold text-sm disabled:opacity-50"
              >
                {payLoading ? 'Verifying Intent & Scoring Risk...' : 'Execute Sandbox Payment'}
              </button>
            </form>

            <div className="lg:col-span-6 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-4">
                Digital Receipt & Risk Telemetry
              </h2>
              {!sandboxReceipt ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  Run a sandbox payment to inspect the cryptographic receipt and AI risk indicator score.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Receipt Number</span>
                      <span className="font-mono font-semibold">{sandboxReceipt.receiptNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Transaction ID</span>
                      <span className="font-mono">{sandboxReceipt.transactionId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Amount</span>
                      <span className="font-mono font-bold tabular-nums">
                        ₹{Number(sandboxReceipt.amount).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Gateway Status</span>
                      <span className="font-semibold uppercase">{sandboxReceipt.status}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Risk Indicator Score</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {sandboxReceipt.riskScore}/100 ({sandboxReceipt.riskLevel})
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {sandboxReceipt.riskAdvisory}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* AI & TECHNOLOGY + MOBILE API ARCHITECTURE */}
      {page === 'ai-tech' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
          <div>
            <p className="text-xs font-medium text-[#C9A227]">APPLIED MACHINE LEARNING & MOBILE APIs</p>
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mt-1">
              AI Risk Detection, Sales Forecasting & Flutter REST Architecture
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Fraud Risk Indicator Analyzer */}
            <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  01. Transaction Fraud Risk Analyzer
                </h2>
                <AlertTriangle className="w-4 h-4 text-[#C9A227]" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Combines z-score anomaly modeling with server-side Gemini analysis. Outputs are risk indicators only, never proof of fraud.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Tx Amount (INR)</label>
                  <input
                    type="number"
                    value={fraudAmount}
                    onChange={(e) => setFraudAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Hourly Velocity</label>
                  <input
                    type="number"
                    value={fraudVelocity}
                    onChange={(e) => setFraudVelocity(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => void runFraudCheck()}
                disabled={fraudLoading}
                className="px-4 py-2.5 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold"
              >
                {fraudLoading ? 'Scoring...' : 'Evaluate Risk Indicator'}
              </button>
              {fraudResult && (
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Risk Score: <span className="font-mono">{fraudResult.riskScore}/100</span> · Level: {fraudResult.riskLevel.toUpperCase()}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">{fraudResult.aiSummary}</p>
                  <p className="font-medium text-[#000080] dark:text-[#FFD700]">
                    Recommended Action: {fraudResult.recommendedAction}
                  </p>
                </div>
              )}
            </div>

            {/* Sales Prediction & Executive Report */}
            <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  02. Sales Prediction & Automated BI Report
                </h2>
                <TrendingUp className="w-4 h-4 text-[#C9A227]" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Runs least-squares linear regression across trailing 6-month revenue and compiles an AI executive summary.
              </p>
              <button
                type="button"
                onClick={() => void runSalesForecast()}
                disabled={forecastLoading}
                className="px-4 py-2.5 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold"
              >
                {forecastLoading ? 'Forecasting...' : 'Generate 3-Month Sales Forecast'}
              </button>
              {forecastResult && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {forecastResult.forecastNext3.map((f) => (
                      <div
                        key={f.horizon}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
                      >
                        <p className="text-xs text-slate-500">{f.horizon} Forecast</p>
                        <p className="font-mono text-sm font-bold text-[#000080] dark:text-[#FFD700] tabular-nums">
                          ₹{f.predictedRevenue.toLocaleString('en-IN')}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {forecastResult.report?.executiveSummary}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Recommendation Engine + Flutter OpenAPI */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                03. Enterprise Product Recommendation Engine
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={recCategory}
                  onChange={(e) => setRecCategory(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                >
                  <option value="Payment Terminals">Payment Terminals</option>
                  <option value="Enterprise Compute">Enterprise Compute</option>
                  <option value="Security Hardware">Security Hardware</option>
                  <option value="Enterprise Suites">Enterprise Suites</option>
                </select>
                <input
                  type="number"
                  value={recBudget}
                  onChange={(e) => setRecBudget(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                />
              </div>
              <button
                type="button"
                onClick={() => void runRecommendations()}
                className="px-4 py-2 rounded-lg bg-[#000080] text-white text-xs font-semibold"
              >
                Compute Recommendations
              </button>
              {recResult && (
                <div className="space-y-2 text-xs">
                  <p className="text-slate-600 dark:text-slate-300">{recResult.rationale}</p>
                  {recResult.recommendations.map((r) => (
                    <div key={r.id} className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="font-medium">{r.name}</span>
                      <span className="font-mono tabular-nums">₹{r.price.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  04. Mobile (Android & iOS) OpenAPI 3.0 Spec
                </h2>
                <FileCode2 className="w-4 h-4 text-[#C9A227]" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Inspect the live REST contract designed for Flutter Android and iOS mobile clients.
              </p>
              <button
                type="button"
                onClick={() => void loadOpenApiSpec()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Load Live /api/docs OpenAPI JSON</span>
              </button>
              {openApiData && (
                <pre className="p-3 rounded-lg bg-slate-950 text-slate-200 text-[11px] overflow-auto max-h-48 font-mono">
                  {openApiData}
                </pre>
              )}
            </div>
          </div>
        </section>
      )}

      {/* CAREERS */}
      {page === 'careers' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <p className="text-xs font-medium text-[#C9A227]">JOIN SJ GROUP OF COMPANIES</p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mt-1 mb-8">
            Open Engineering & Operations Roles
          </h1>
          <div className="space-y-4">
            {CAREERS_OPENINGS.map((job) => (
              <div
                key={job.id}
                className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {job.division} · {job.location} · {job.type}
                  </p>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1">
                    {job.title}
                  </h2>
                  <p className="text-xs font-mono text-[#000080] dark:text-[#FFD700] mt-1 tabular-nums">
                    {job.compensation}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setApplyingRole(job.title)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Apply Now</span>
                </button>
              </div>
            ))}
          </div>

          {applyingRole && (
            <div className="mt-8 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-w-xl">
              <h3 className="font-display text-lg font-bold">Apply for {applyingRole}</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitContactLead({
                    name: applicantName,
                    email: applicantEmail,
                    phone: '',
                    division: 'Careers',
                    message: `Candidate application for role: ${applyingRole}`,
                  });
                  setApplyingRole(null);
                  setApplicantName('');
                  setApplicantEmail('');
                }}
                className="mt-4 space-y-3"
              >
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
                <input
                  type="email"
                  required
                  value={applicantEmail}
                  onChange={(e) => setApplicantEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#000080] text-white text-xs font-semibold"
                  >
                    Submit Application
                  </button>
                  <button
                    type="button"
                    onClick={() => setApplyingRole(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      )}

      {/* CONTACT US */}
      {page === 'contact' && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-medium text-[#C9A227]">ENTERPRISE RELATIONS</p>
              <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                Contact SJ GROUP OF COMPANIES
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Connect with our commercial procurement, payment gateway onboarding, or AI architecture specialists.
              </p>
              <div className="pt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                <p><strong>Headquarters:</strong> Level 14, SJ Corporate Tower, Bandra Kurla Complex, Mumbai 400051</p>
                <p>
                  <strong>Enterprise Desk:</strong>{' '}
                  <a href="mailto:cshashank165@gmail.com" className="text-[#000080] dark:text-[#FFD700] hover:underline">
                    cshashank165@gmail.com
                  </a>
                </p>
                <p>
                  <strong>Phone:</strong>{' '}
                  <a href="tel:+919036688219" className="text-[#000080] dark:text-[#FFD700] font-mono tabular-nums hover:underline">
                    +91 9036688219
                  </a>
                </p>
              </div>
            </div>

            <form
              onSubmit={handleLeadSubmit}
              className="lg:col-span-7 p-6 sm:p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
            >
              {leadSubmitted && (
                <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Your inquiry has been logged with SJ Group Enterprise Relations.</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="Full Name"
                  className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
                <input
                  type="email"
                  required
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  placeholder="Corporate Email"
                  className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="tel"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  placeholder="Phone (Optional)"
                  className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
                <select
                  value={leadDivision}
                  onChange={(e) => setLeadDivision(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  {CORPORATE_DIVISIONS.map((d) => (
                    <option key={d.code} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={4}
                required
                value={leadMessage}
                onChange={(e) => setLeadMessage(e.target.value)}
                placeholder="Describe your integration, procurement, or partnership requirements..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] font-semibold text-sm"
              >
                Send Enterprise Inquiry
              </button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}
