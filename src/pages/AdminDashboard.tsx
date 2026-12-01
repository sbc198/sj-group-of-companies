import { useState } from 'react';
import {
  Activity,
  BarChart3,
  Briefcase,
  CreditCard,
  Database,
  Download,
  FileText,
  Package,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { Sidebar, SidebarNavItem } from '../components/layout/Sidebar';
import { useApp } from '../context/AppContext';
import { EmployeeItem, ProductItem, UserRole } from '../types/sj';

export function AdminDashboard() {
  const {
    currentUser,
    allUsers,
    products,
    orders,
    transactions,
    refunds,
    employees,
    auditLogs,
    siteContent,
    supportTickets,
    adminUpdateOrderStatus,
    adminResolveRefund,
    adminUpsertProduct,
    adminUpsertEmployee,
    adminUpdateSiteContent,
    adminReplyTicket,
    adminUpdateUserRole,
    seedFirestoreCatalog,
    setRoute,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState('overview');

  // Product editor state
  const [prodName, setProdName] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodCategory, setProdCategory] = useState('Payment Terminals');
  const [prodPrice, setProdPrice] = useState('19900');
  const [prodStock, setProdStock] = useState('25');

  // Employee editor state
  const [empName, setEmpName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empDept, setEmpDept] = useState('FinTech Engineering');
  const [empRole, setEmpRole] = useState('Systems Engineer');
  const [empPayroll, setEmpPayroll] = useState('165000');
  const [empTask, setEmpTask] = useState('');

  // BI Forecast state
  const [biReport, setBiReport] = useState<{
    periodGrowthPercent: number;
    forecastNext3: Array<{ horizon: string; predictedRevenue: number }>;
    report: { executiveSummary?: string; strategicActions?: string[] };
  } | null>(null);

  const isAuthorized =
    currentUser &&
    (currentUser.role === 'admin' || currentUser.role === 'super_admin' || currentUser.role === 'employee');

  if (!isAuthorized) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">Administrative Access Restricted</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
          Sign in with an authorized administrator account to access SJ Group executive analytics and operations.
        </p>
        <button
          type="button"
          onClick={() => setRoute('login')}
          className="mt-5 px-5 py-2.5 rounded-lg bg-[#000080] text-white text-xs font-semibold"
        >
          Sign In
        </button>
      </div>
    );
  }

  const totalRevenue = transactions
    .filter((t) => t.status === 'captured' || t.status === 'pending')
    .reduce((a, b) => a + b.amount, 0);
  const pendingOrders = orders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length;
  const fraudAlerts = transactions.filter((t) => t.riskLevel === 'high' || t.status === 'flagged').length;

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Executive Overview', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'users', label: 'Users & RBAC', icon: <Users className="w-4 h-4" />, badge: allUsers.length },
    { id: 'products', label: 'Products & Inventory', icon: <Package className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders & Refunds', icon: <CreditCard className="w-4 h-4" />, badge: pendingOrders },
    { id: 'risk', label: 'Payments & Risk Alerts', icon: <ShieldAlert className="w-4 h-4" />, badge: fraudAlerts },
    { id: 'employees', label: 'Employee & HR', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'cms', label: 'Website Content', icon: <FileText className="w-4 h-4" /> },
    { id: 'audit', label: 'Tickets & Audit Logs', icon: <Activity className="w-4 h-4" /> },
  ];

  const monthlySeries = [420000, 468000, 515000, 502000, 574000, Math.max(638000, totalRevenue)];
  const maxBar = Math.max(...monthlySeries, 1);

  const exportAdminReport = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      company: 'SJ GROUP OF COMPANIES',
      kpis: {
        registeredUsers: allUsers.length,
        totalOrders: orders.length,
        totalRevenueInr: totalRevenue,
        pendingOrders,
        fraudRiskIndicators: fraudAlerts,
        employeeCount: employees.length,
      },
      orders,
      transactions,
      employees,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sj-group-executive-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const generateAiForecast = async () => {
    const res = await fetch('/api/ai/sales-forecast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ series: monthlySeries }),
    });
    const data = await res.json();
    if (res.ok) {
      setBiReport(data);
      showToast('success', 'Executive AI forecast updated.');
    } else {
      showToast('error', data.error || 'Forecast error.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row bg-slate-50 dark:bg-[#071122]">
      <Sidebar
        title="Admin Console"
        subtitle="SJ GROUP GOVERNANCE"
        items={navItems}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        footerActions={
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => void seedFirestoreCatalog()}
              className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5"
            >
              <Database className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>Sync Baseline to Firestore</span>
            </button>
            <button
              type="button"
              onClick={() => setRoute('customer-dashboard')}
              className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              Customer View
            </button>
          </div>
        }
      />

      <main className="flex-1 p-5 sm:p-8 max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-6">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Admin Console / {navItems.find((n) => n.id === activeTab)?.label}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              SJ GROUP OF COMPANIES Operations
            </h1>
          </div>
          <button
            type="button"
            onClick={exportAdminReport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Executive Report</span>
          </button>
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Registered Users', value: String(allUsers.length || 1) },
                { label: 'Total Orders', value: String(orders.length) },
                { label: 'Captured Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}` },
                { label: 'High Risk Indicators', value: String(fraudAlerts) },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
                  <p className="mt-2 text-2xl font-display font-bold text-[#000080] dark:text-[#FFD700] tabular-nums">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Revenue & AI Sales Prediction Chart */}
            <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold">Trailing 6-Month Revenue & AI Forecast</h2>
                  <p className="text-xs text-slate-500">Monthly INR billing trajectory across all divisions</p>
                </div>
                <button
                  type="button"
                  onClick={() => void generateAiForecast()}
                  className="px-3.5 py-2 rounded-lg bg-[#000080] text-white text-xs font-semibold"
                >
                  Run AI Sales Forecast
                </button>
              </div>

              <div className="h-48 flex items-end gap-4 pt-4 border-b border-slate-200 dark:border-slate-800 pb-2">
                {monthlySeries.map((val, idx) => {
                  const pct = Math.max(12, Math.round((val / maxBar) * 100));
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[11px] font-mono tabular-nums text-slate-500">
                        ₹{Math.round(val / 1000)}k
                      </span>
                      <div
                        className="w-full max-w-[44px] rounded-t-md bg-[#000080] dark:bg-[#C9A227]"
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-xs text-slate-500">M{idx + 1}</span>
                    </div>
                  );
                })}
              </div>

              {biReport && (
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                  <p className="font-semibold">
                    AI Growth Trajectory: {biReport.periodGrowthPercent}% · Next 3M Projections:{' '}
                    {biReport.forecastNext3.map((f) => `${f.horizon}: ₹${f.predictedRevenue.toLocaleString('en-IN')}`).join(' · ')}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">{biReport.report?.executiveSummary}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* USERS & RBAC */}
        {activeTab === 'users' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-base font-bold">User Management & Role-Based Access Control</h2>
            </div>
            {allUsers.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Sign in as Super Admin ({currentUser.email}) to view synced Firestore accounts.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {allUsers.map((u) => (
                      <tr key={u.uid}>
                        <td className="px-4 py-3 font-medium">{u.fullName}</td>
                        <td className="px-4 py-3 text-xs font-mono">{u.email}</td>
                        <td className="px-4 py-3">
                          <select
                            value={u.role}
                            onChange={(e) => void adminUpdateUserRole(u.uid, e.target.value as UserRole, u.status)}
                            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                          >
                            <option value="customer">customer</option>
                            <option value="employee">employee</option>
                            <option value="admin">admin</option>
                            <option value="super_admin">super_admin</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={u.status}
                            onChange={(e) =>
                              void adminUpdateUserRole(u.uid, u.role, e.target.value as 'active' | 'suspended')
                            }
                            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                          >
                            <option value="active">active</option>
                            <option value="suspended">suspended</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* PRODUCTS & INVENTORY */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const item: ProductItem = {
                  id: `prod_${Date.now()}`,
                  sku: prodSku,
                  name: prodName,
                  category: prodCategory,
                  division: 'SJ Enterprise Commerce',
                  description: 'Enterprise commercial deployment SKU managed via Admin Inventory.',
                  price: Number(prodPrice),
                  stock: Number(prodStock),
                  rating: 4.8,
                  imageUrl: products[0]?.imageUrl || '',
                  featured: true,
                };
                void adminUpsertProduct(item);
                setProdName('');
                setProdSku('');
              }}
              className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-5 gap-3"
            >
              <input
                type="text"
                required
                value={prodSku}
                onChange={(e) => setProdSku(e.target.value)}
                placeholder="SKU (e.g. SJ-902)"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
              />
              <input
                type="text"
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="Product Name"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:col-span-2"
              />
              <input
                type="number"
                required
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
                placeholder="Price INR"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#000080] text-white text-xs font-semibold"
              >
                Add Product
              </button>
            </form>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                      <td className="px-4 py-3 font-medium">{p.name}</td>
                      <td className="px-4 py-3 text-xs">{p.category}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        ₹{p.price.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{p.stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ORDERS & REFUNDS */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display text-base font-bold">Order Fulfillment</h2>
              </div>
              {orders.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">No orders in queue.</div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-3 font-mono text-xs">{o.id}</td>
                        <td className="px-4 py-3 text-xs">{o.customerEmail}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          ₹{o.total.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={o.status}
                            onChange={(e) => void adminUpdateOrderStatus(o.id, e.target.value as typeof o.status)}
                            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                          >
                            <option value="pending">pending</option>
                            <option value="confirmed">confirmed</option>
                            <option value="shipped">shipped</option>
                            <option value="delivered">delivered</option>
                            <option value="refunded">refunded</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {refunds.length > 0 && (
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="font-display text-sm font-bold">Refund Approvals</h3>
                {refunds.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800 text-xs">
                    <span>{r.orderId} · ₹{r.amount.toLocaleString('en-IN')} · {r.reason}</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void adminResolveRefund(r.id, 'approved')}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void adminResolveRefund(r.id, 'rejected')}
                        className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PAYMENTS & FRAUD RISK ALERTS */}
        {activeTab === 'risk' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-base font-bold">Payment Ledger & AI Fraud Risk Indicators</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Risk scores are statistical indicators supporting analyst review, never proof of fraud.
              </p>
            </div>
            {transactions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No payment transactions recorded yet.</div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Receipt</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Risk Indicator</th>
                    <th className="px-4 py-3">Advisory</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3 font-mono text-xs">{t.receiptNumber}</td>
                      <td className="px-4 py-3 text-xs uppercase font-semibold">{t.status}</td>
                      <td className="px-4 py-3 text-xs font-mono">
                        {t.riskScore}/100 ({t.riskLevel})
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{t.riskAdvisory}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        ₹{t.amount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* EMPLOYEE & HR MANAGEMENT */}
        {activeTab === 'employees' && (
          <div className="space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const emp: EmployeeItem = {
                  id: `emp_${Date.now()}`,
                  employeeCode: `SJ-${Math.floor(200 + Math.random() * 799)}`,
                  fullName: empName,
                  email: empEmail,
                  department: empDept,
                  designation: empRole,
                  attendanceRate: 97.5,
                  leaveBalance: 14,
                  monthlyPayrollInr: Number(empPayroll),
                  assignedTask: empTask || 'Onboarding & Division Operations',
                  performanceScore: 92,
                  status: 'active',
                };
                void adminUpsertEmployee(emp);
                setEmpName('');
                setEmpEmail('');
                setEmpTask('');
              }}
              className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <input
                type="text"
                required
                value={empName}
                onChange={(e) => setEmpName(e.target.value)}
                placeholder="Employee Full Name"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <input
                type="email"
                required
                value={empEmail}
                onChange={(e) => setEmpEmail(e.target.value)}
                placeholder="Corporate Email"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <input
                type="text"
                value={empDept}
                onChange={(e) => setEmpDept(e.target.value)}
                placeholder="Department"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <input
                type="text"
                value={empRole}
                onChange={(e) => setEmpRole(e.target.value)}
                placeholder="Designation"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <input
                type="text"
                value={empTask}
                onChange={(e) => setEmpTask(e.target.value)}
                placeholder="Assigned Task"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#000080] text-white text-xs font-semibold"
              >
                Register Employee
              </button>
            </form>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Task</th>
                    <th className="px-4 py-3 text-right">Attendance</th>
                    <th className="px-4 py-3 text-right">Payroll</th>
                    <th className="px-4 py-3 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {employees.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-3 font-mono text-xs">{e.employeeCode}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-xs">{e.fullName}</p>
                        <p className="text-[11px] text-slate-500">{e.designation}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">{e.department}</td>
                      <td className="px-4 py-3 text-xs max-w-[220px] truncate">{e.assignedTask}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{e.attendanceRate}%</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                        ₹{e.monthlyPayrollInr.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{e.performanceScore}/100</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* WEBSITE CMS */}
        {activeTab === 'cms' && (
          <div className="space-y-4 max-w-3xl">
            {siteContent.map((block) => (
              <div
                key={block.id}
                className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <p className="text-xs font-mono text-[#C9A227] uppercase">Section: {block.sectionKey}</p>
                <input
                  type="text"
                  defaultValue={block.headline}
                  onBlur={(e) =>
                    void adminUpdateSiteContent({ ...block, headline: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
                />
                <textarea
                  rows={3}
                  defaultValue={block.subheadline}
                  onBlur={(e) =>
                    void adminUpdateSiteContent({ ...block, subheadline: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                />
                <p className="text-[11px] text-slate-500">Changes save on blur and update the public homepage.</p>
              </div>
            ))}
          </div>
        )}

        {/* SUPPORT TICKETS & AUDIT LOGS */}
        {activeTab === 'audit' && (
          <div className="space-y-6">
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <h2 className="font-display text-base font-bold">Support Ticket Queue</h2>
              {supportTickets.length === 0 ? (
                <p className="text-sm text-slate-500">No active tickets.</p>
              ) : (
                supportTickets.map((t) => (
                  <div key={t.id} className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="font-semibold">{t.subject}</span>
                      <span className="uppercase text-[#C9A227]">{t.status}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{t.message}</p>
                    <button
                      type="button"
                      onClick={() =>
                        void adminReplyTicket(t.id, 'resolved', 'Reviewed and resolved by SJ Group Operations Desk.')
                      }
                      className="px-3 py-1.5 rounded bg-[#000080] text-white font-semibold"
                    >
                      Mark Resolved
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <h2 className="font-display text-base font-bold mb-2">Immutable Audit Trail</h2>
              {auditLogs.length === 0 ? (
                <p className="text-sm text-slate-500">Audit events appear here as authenticated actions occur.</p>
              ) : (
                auditLogs.slice(0, 15).map((log) => (
                  <div key={log.id} className="flex flex-wrap justify-between gap-2 py-2 border-b border-slate-100 dark:border-slate-800 text-xs">
                    <span className="font-mono font-semibold">{log.action}</span>
                    <span className="text-slate-600 dark:text-slate-300">{log.details}</span>
                    <span className="font-mono text-slate-500">{log.actorEmail}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
