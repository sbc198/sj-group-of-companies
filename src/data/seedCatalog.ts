import { CategoryItem, EmployeeItem, ProductItem, SiteContentItem } from '../types/sj';

export const GENERATED_IMAGES = {
  heroHq: '/src/assets/images/hero_sj_headquarters_1796124025540.jpg',
  fintechDivision: '/src/assets/images/division_fintech_payments_1796124025771.jpg',
  aiDivision: '/src/assets/images/division_ai_systems_1796124026496.jpg',
  smartTerminal: '/src/assets/images/product_smart_terminal_1796124027812.jpg',
  enterpriseHub: '/src/assets/images/product_enterprise_hub_1796124027594.jpg',
  securityKey: '/src/assets/images/product_security_key_1796124027927.jpg',
};

export const INITIAL_CATEGORIES: CategoryItem[] = [
  { id: 'cat_fintech', name: 'Payment Terminals', slug: 'payment-terminals', division: 'SJ FinTech' },
  { id: 'cat_compute', name: 'Enterprise Compute', slug: 'enterprise-compute', division: 'SJ AI & Cloud' },
  { id: 'cat_security', name: 'Security Hardware', slug: 'security-hardware', division: 'SJ CyberDefense' },
  { id: 'cat_software', name: 'Enterprise Suites', slug: 'enterprise-suites', division: 'SJ Digital' },
];

export const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: 'prod_sj_pos_pro',
    sku: 'SJ-FIN-901',
    name: 'SJ Pay Terminal Pro X4',
    category: 'Payment Terminals',
    division: 'SJ FinTech',
    description:
      'Dual-screen contactless NFC, EMV chip, and QR settlement terminal engineered for high-throughput retail and corporate desks.',
    price: 24990,
    stock: 42,
    rating: 4.9,
    imageUrl: GENERATED_IMAGES.smartTerminal,
    featured: true,
  },
  {
    id: 'prod_sj_edge_node',
    sku: 'SJ-AI-2100',
    name: 'SJ Edge Compute Appliance 2100',
    category: 'Enterprise Compute',
    division: 'SJ AI & Cloud',
    description:
      'Rack-mountable edge inference node built for real-time fraud scoring, branch telemetry, and low-latency ERP workloads.',
    price: 148500,
    stock: 16,
    rating: 4.8,
    imageUrl: GENERATED_IMAGES.enterpriseHub,
    featured: true,
  },
  {
    id: 'prod_sj_bio_key',
    sku: 'SJ-SEC-402',
    name: 'SJ Vault FIDO2 Biometric Key',
    category: 'Security Hardware',
    division: 'SJ CyberDefense',
    description:
      'Hardware-backed FIDO2 / WebAuthn security token with capacitive fingerprint verification for zero-trust enterprise access.',
    price: 6490,
    stock: 120,
    rating: 4.9,
    imageUrl: GENERATED_IMAGES.securityKey,
    featured: true,
  },
  {
    id: 'prod_sj_treasury_card',
    sku: 'SJ-FIN-708',
    name: 'SJ Corporate Treasury Metal Card Kit',
    category: 'Payment Terminals',
    division: 'SJ FinTech',
    description:
      'Executive multi-currency commercial expense card provisioning kit with automated ledger reconciliation and spending policies.',
    price: 12500,
    stock: 64,
    rating: 4.7,
    imageUrl: GENERATED_IMAGES.fintechDivision,
    featured: false,
  },
  {
    id: 'prod_sj_ai_suite',
    sku: 'SJ-DIG-550',
    name: 'SJ Pulse AI Risk & Forecasting License',
    category: 'Enterprise Suites',
    division: 'SJ AI & Cloud',
    description:
      'Annual enterprise seat license for automated revenue forecasting, transaction anomaly scoring, and executive BI reporting.',
    price: 54000,
    stock: 99,
    rating: 4.8,
    imageUrl: GENERATED_IMAGES.aiDivision,
    featured: false,
  },
  {
    id: 'prod_sj_omni_pos_dock',
    sku: 'SJ-FIN-320',
    name: 'SJ Retail Settlement Dock & Receipt Printer',
    category: 'Payment Terminals',
    division: 'SJ FinTech',
    description:
      'Thermal receipt module and braided power cradle compatible with all SJ Pay terminal hardware across multi-store chains.',
    price: 8900,
    stock: 58,
    rating: 4.6,
    imageUrl: GENERATED_IMAGES.smartTerminal,
    featured: false,
  },
];

export const INITIAL_EMPLOYEES: EmployeeItem[] = [
  {
    id: 'emp_001',
    employeeCode: 'SJ-101',
    fullName: 'Aarav Kulkarni',
    email: 'aarav.kulkarni@sjgroup.in',
    department: 'FinTech Engineering',
    designation: 'Principal Payment Architect',
    attendanceRate: 98.4,
    leaveBalance: 14,
    monthlyPayrollInr: 245000,
    assignedTask: 'ISO-8583 UPI Sandbox Gateway Settlement Reconciliation',
    performanceScore: 95,
    status: 'active',
  },
  {
    id: 'emp_002',
    employeeCode: 'SJ-104',
    fullName: 'Meera Nair',
    email: 'meera.nair@sjgroup.in',
    department: 'AI & Data Science',
    designation: 'Lead Risk Modeling Engineer',
    attendanceRate: 96.8,
    leaveBalance: 11,
    monthlyPayrollInr: 228000,
    assignedTask: 'Calibrate Anomaly Z-Score Thresholds for Q4 Commerce Surge',
    performanceScore: 93,
    status: 'active',
  },
  {
    id: 'emp_003',
    employeeCode: 'SJ-112',
    fullName: 'Rohan Deshmukh',
    email: 'rohan.deshmukh@sjgroup.in',
    department: 'Enterprise Commerce',
    designation: 'Head of Supply Operations',
    attendanceRate: 94.2,
    leaveBalance: 9,
    monthlyPayrollInr: 185000,
    assignedTask: 'Expand Western Region Hardware Dispatch Hub',
    performanceScore: 91,
    status: 'active',
  },
  {
    id: 'emp_004',
    employeeCode: 'SJ-119',
    fullName: 'Ananya Verma',
    email: 'ananya.verma@sjgroup.in',
    department: 'Compliance & Legal',
    designation: 'Data Protection Officer',
    attendanceRate: 99.1,
    leaveBalance: 16,
    monthlyPayrollInr: 210000,
    assignedTask: 'DPDP Act & RBI Payment Aggregation Audit Readiness',
    performanceScore: 97,
    status: 'on_leave',
  },
];

export const INITIAL_SITE_CONTENT: SiteContentItem[] = [
  {
    id: 'hero_primary',
    sectionKey: 'hero',
    headline: 'Integrated Commerce, FinTech & AI Infrastructure for Modern Enterprises',
    subheadline:
      'SJ GROUP OF COMPANIES unites regulated digital payment rails, enterprise hardware commerce, and applied machine learning into one resilient operating platform.',
    ctaLabel: 'Explore Client Portal',
  },
  {
    id: 'about_mission',
    sectionKey: 'about',
    headline: 'Built in India for High-Trust Institutional Scale',
    subheadline:
      'Founded to bridge physical enterprise commerce and programmable financial systems, SJ Group serves 1,400+ commercial partners with transparent auditability and 99.98% platform reliability.',
    ctaLabel: 'Review Our Companies',
  },
];

export const CORPORATE_DIVISIONS = [
  {
    code: '01',
    name: 'SJ FinTech & Digital Payments',
    focus: 'Settlement & Treasury Rails',
    summary:
      'Sandbox-verified UPI, card tokenization, corporate expense cards, and automated digital receipt reconciliation without storing sensitive credentials.',
    metrics: '4.2M+ Monthly Ledger Events',
    image: GENERATED_IMAGES.fintechDivision,
  },
  {
    code: '02',
    name: 'SJ AI & Cloud Systems',
    focus: 'Applied Risk & Forecasting',
    summary:
      'Statistical anomaly scoring, demand forecasting regressions, and Gemini-assisted enterprise intelligence built for operational decision-makers.',
    metrics: '<45ms Risk Scoring Latency',
    image: GENERATED_IMAGES.aiDivision,
  },
  {
    code: '03',
    name: 'SJ Enterprise Commerce',
    focus: 'Hardware & B2B Supply',
    summary:
      'Commercial POS terminals, edge compute appliances, biometric security tokens, and real-time order fulfillment with transparent tracking.',
    metrics: '99.2% On-Time Dispatch',
    image: GENERATED_IMAGES.smartTerminal,
  },
  {
    code: '04',
    name: 'SJ Workforce & Advisory',
    focus: 'Operations & Governance',
    summary:
      'Unified HR, attendance, payroll governance, and DPDP/RBI compliance consulting supporting multi-division conglomerates.',
    metrics: '1,400+ Enterprise Clients',
    image: GENERATED_IMAGES.enterpriseHub,
  },
];

export const ACTIVE_COUPONS: Record<string, { discountPercent: number; label: string }> = {
  SJGROUP10: { discountPercent: 10, label: '10% Corporate Partner Discount' },
  ENTERPRISE15: { discountPercent: 15, label: '15% Enterprise Bulk Advantage' },
};

export const CAREERS_OPENINGS = [
  {
    id: 'job_1',
    title: 'Senior Full-Stack Systems Engineer',
    division: 'SJ AI & Cloud Systems',
    location: 'Bengaluru · Hybrid',
    type: 'Full-Time',
    compensation: '₹32L – ₹44L CTC',
  },
  {
    id: 'job_2',
    title: 'Lead Risk & Fraud ML Engineer',
    division: 'SJ FinTech & Digital Payments',
    location: 'Mumbai · On-Site',
    type: 'Full-Time',
    compensation: '₹36L – ₹50L CTC',
  },
  {
    id: 'job_3',
    title: 'Mobile Architect (Flutter iOS & Android)',
    division: 'SJ Enterprise Commerce',
    location: 'Pune · Hybrid',
    type: 'Full-Time',
    compensation: '₹26L – ₹36L CTC',
  },
  {
    id: 'job_4',
    title: 'Payments Compliance & Security Analyst',
    division: 'SJ Workforce & Advisory',
    location: 'Gurugram · Hybrid',
    type: 'Full-Time',
    compensation: '₹22L – ₹30L CTC',
  },
];
