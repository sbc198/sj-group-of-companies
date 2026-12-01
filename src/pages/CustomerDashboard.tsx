import { useState } from 'react';
import {
  Bell,
  CreditCard,
  Download,
  LayoutDashboard,
  LifeBuoy,
  Package,
  Shield,
  User,
} from 'lucide-react';
import { Sidebar, SidebarNavItem } from '../components/layout/Sidebar';
import { useApp } from '../context/AppContext';

export function CustomerDashboard() {
  const {
    currentUser,
    orders,
    transactions,
    refunds,
    notifications,
    supportTickets,
    updateProfileDetails,
    requestRefund,
    markNotificationRead,
    createSupportTicket,
    setRoute,
  } = useApp();

  const [activeTab, setActiveTab] = useState('overview');

  // Profile form
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [mobile, setMobile] = useState(currentUser?.mobile || '');
  const [dob, setDob] = useState(currentUser?.dob || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(Boolean(currentUser?.twoFactorEnabled));

  // Refund modal inline state
  const [refundOrderId, setRefundOrderId] = useState('');
  const [refundReason, setRefundReason] = useState('');

  // Support ticket form
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState<'billing' | 'order' | 'technical' | 'account' | 'fraud_review'>('order');
  const [ticketPriority, setTicketPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [ticketMessage, setTicketMessage] = useState('');

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">Customer Portal Sign-In Required</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
          Sign in to inspect your orders, digital receipts, and account settings.
        </p>
        <button
          type="button"
          onClick={() => setRoute('login')}
          className="mt-5 px-5 py-2.5 rounded-lg bg-[#000080] text-white text-xs font-semibold"
        >
          Go to Login
        </button>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile & Settings', icon: <User className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders & Tracking', icon: <Package className="w-4 h-4" />, badge: orders.length },
    { id: 'payments', label: 'Payments & Receipts', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount },
    { id: 'support', label: 'Support Tickets', icon: <LifeBuoy className="w-4 h-4" /> },
    { id: 'security', label: 'Security Settings', icon: <Shield className="w-4 h-4" /> },
  ];

  const downloadTransactionsCsv = () => {
    const header = 'Receipt,OrderID,AmountINR,Method,Status,RiskScore,RiskLevel,Timestamp\n';
    const rows = transactions
      .map(
        (t) =>
          `"${t.receiptNumber}","${t.orderId}",${t.amount},"${t.methodLabel}","${t.status}",${t.riskScore},"${t.riskLevel}","${t.createdAtLabel}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sj-group-transactions-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row bg-slate-50 dark:bg-[#071122]">
      <Sidebar
        title="Customer Portal"
        subtitle="SJ GROUP ACCOUNT"
        items={navItems}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        footerActions={
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setRoute('products')}
              className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Browse Storefront
            </button>
            {(currentUser.role === 'admin' || currentUser.role === 'super_admin') && (
              <button
                type="button"
                onClick={() => setRoute('admin-dashboard')}
                className="w-full py-2 px-3 rounded-lg bg-[#000080] text-white text-xs font-semibold"
              >
                Open Admin Console
              </button>
            )}
          </div>
        }
      />

      <main className="flex-1 p-5 sm:p-8 max-w-6xl">
        {/* Top contextual breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-6">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Customer Portal / {navItems.find((i) => i.id === activeTab)?.label}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              Welcome, {currentUser.fullName}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setRoute('products')}
            className="px-4 py-2 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold"
          >
            New Order
          </button>
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Orders', value: String(orders.length) },
                {
                  label: 'Total Spend (INR)',
                  value: `₹${transactions.reduce((a, b) => a + b.amount, 0).toLocaleString('en-IN')}`,
                },
                { label: 'Open Tickets', value: String(supportTickets.filter((t) => t.status === 'open').length) },
                { label: 'Unread Alerts', value: String(unreadCount) },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                  <p className="mt-2 text-2xl font-display font-bold text-[#000080] dark:text-[#FFD700] tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-base font-bold mb-4">Recent Activity</h2>
              {orders.length === 0 && transactions.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No orders yet. Visit the E-Commerce Store to procure SJ Group hardware or enterprise suites.
                </p>
              ) : (
                <div className="space-y-3 text-sm">
                  {orders.slice(0, 5).map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 border-b border-slate-100 dark:border-slate-800"
                    >
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{o.itemsSummary}</p>
                        <p className="text-xs text-slate-500 font-mono">
                          {o.id} · {o.createdAtLabel}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-semibold tabular-nums">₹{o.total.toLocaleString('en-IN')}</p>
                        <p className="text-xs uppercase text-[#C9A227] font-medium">{o.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PROFILE & ACCOUNT SETTINGS */}
        {activeTab === 'profile' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void updateProfileDetails({ fullName, mobile, dob, address, twoFactorEnabled });
            }}
            className="max-w-2xl p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h2 className="font-display text-lg font-bold">Profile Management & Account Settings</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email Address</label>
                <input
                  type="email"
                  disabled
                  value={currentUser.email}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-sm text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Corporate / Billing Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold"
            >
              Save Profile Changes
            </button>
          </form>
        )}

        {/* ORDERS & REFUND REQUESTS */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-display text-base font-bold">Order Tracking</h2>
              </div>
              {orders.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">No orders placed yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Order ID</th>
                        <th className="px-4 py-3">Items</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td className="px-4 py-3 font-mono text-xs">{o.id}</td>
                          <td className="px-4 py-3 text-xs">{o.itemsSummary}</td>
                          <td className="px-4 py-3 text-xs font-semibold uppercase text-[#000080] dark:text-[#FFD700]">
                            {o.status}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            ₹{o.total.toLocaleString('en-IN')}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {o.status === 'confirmed' && (
                              <button
                                type="button"
                                onClick={() => setRefundOrderId(o.id)}
                                className="text-xs font-medium text-rose-600 hover:underline"
                              >
                                Request Refund
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {refundOrderId && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ord = orders.find((o) => o.id === refundOrderId);
                  const tx = transactions.find((t) => t.orderId === refundOrderId);
                  if (ord) {
                    void requestRefund({
                      orderId: ord.id,
                      transactionId: tx?.id || '',
                      amount: ord.total,
                      reason: refundReason,
                    });
                  }
                  setRefundOrderId('');
                  setRefundReason('');
                }}
                className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-w-lg space-y-3"
              >
                <h3 className="font-display text-sm font-bold">Submit Refund Request ({refundOrderId})</h3>
                <textarea
                  required
                  rows={3}
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Describe reason for refund..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#000080] text-white text-xs font-semibold"
                  >
                    Submit Request
                  </button>
                  <button
                    type="button"
                    onClick={() => setRefundOrderId('')}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {refunds.length > 0 && (
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold mb-3">Refund Requests</h3>
                <div className="space-y-2 text-xs">
                  {refunds.map((r) => (
                    <div key={r.id} className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                      <span>Order {r.orderId} · {r.reason}</span>
                      <span className="font-semibold uppercase text-[#C9A227]">{r.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PAYMENTS & DIGITAL RECEIPTS */}
        {activeTab === 'payments' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold">Payment History & Digital Receipts</h2>
                <p className="text-xs text-slate-500 mt-0.5">All records exclude sensitive CVV, UPI PIN, and banking secrets.</p>
              </div>
              <button
                type="button"
                onClick={downloadTransactionsCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
            {transactions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No transactions recorded yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Receipt</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Risk Indicator</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {transactions.map((t) => (
                      <tr key={t.id}>
                        <td className="px-4 py-3 font-mono text-xs">{t.receiptNumber}</td>
                        <td className="px-4 py-3 text-xs">{t.methodLabel}</td>
                        <td className="px-4 py-3 text-xs font-semibold uppercase">{t.status}</td>
                        <td className="px-4 py-3 text-xs font-mono">
                          {t.riskScore}/100 ({t.riskLevel})
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          ₹{t.amount.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="font-display text-base font-bold">Notifications & Payment Alerts</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500">All caught up — no active notifications.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-medium text-[#C9A227] uppercase">{n.category} · {n.createdAtLabel}</p>
                    <p className="text-sm font-semibold mt-0.5">{n.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(n.id)}
                      className="text-xs font-semibold text-[#000080] dark:text-[#FFD700] whitespace-nowrap"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* SUPPORT TICKETS */}
        {activeTab === 'support' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void createSupportTicket({
                  subject: ticketSubject,
                  category: ticketCategory,
                  priority: ticketPriority,
                  message: ticketMessage,
                });
                setTicketSubject('');
                setTicketMessage('');
              }}
              className="lg:col-span-5 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <h2 className="font-display text-base font-bold">Open Support Ticket</h2>
              <input
                type="text"
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Subject"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value as typeof ticketCategory)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                >
                  <option value="order">Order</option>
                  <option value="billing">Billing</option>
                  <option value="technical">Technical</option>
                  <option value="account">Account</option>
                  <option value="fraud_review">Risk Review</option>
                </select>
                <select
                  value={ticketPriority}
                  onChange={(e) => setTicketPriority(e.target.value as typeof ticketPriority)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
              </div>
              <textarea
                rows={4}
                required
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                placeholder="Describe your request..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold"
              >
                Create Ticket
              </button>
            </form>

            <div className="lg:col-span-7 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <h2 className="font-display text-base font-bold">Your Tickets</h2>
              {supportTickets.length === 0 ? (
                <p className="text-sm text-slate-500">No support tickets submitted.</p>
              ) : (
                supportTickets.map((t) => (
                  <div key={t.id} className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-mono text-slate-500">{t.id} · {t.category}</span>
                      <span className="font-semibold uppercase text-[#C9A227]">{t.status}</span>
                    </div>
                    <p className="text-sm font-semibold">{t.subject}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{t.message}</p>
                    {t.adminReply && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 pt-1">
                        Desk Reply: {t.adminReply}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* SECURITY SETTINGS */}
        {activeTab === 'security' && (
          <div className="max-w-2xl p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="font-display text-lg font-bold">Security & Verification Status</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span>Email Verification</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {currentUser.emailVerified ? 'Verified' : 'Pending OTP'}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span>Mobile OTP Verification</span>
                <span className="font-semibold">
                  {currentUser.mobileVerified ? 'Verified' : 'Unverified'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span>Two-Factor Authentication (2FA)</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = !twoFactorEnabled;
                    setTwoFactorEnabled(next);
                    void updateProfileDetails({
                      fullName,
                      mobile,
                      dob,
                      address,
                      twoFactorEnabled: next,
                    });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    twoFactorEnabled
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {twoFactorEnabled ? 'Enabled' : 'Enable 2FA'}
                </button>
              </div>
              <div className="flex justify-between py-2">
                <span>Role & Access Tier</span>
                <span className="font-mono text-xs uppercase">{currentUser.role}</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
