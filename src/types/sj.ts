export type PageRoute =
  | 'home'
  | 'about'
  | 'companies'
  | 'services'
  | 'products'
  | 'ai-tech'
  | 'payments'
  | 'ecommerce'
  | 'careers'
  | 'contact'
  | 'login'
  | 'register'
  | 'customer-dashboard'
  | 'admin-dashboard';

export type UserRole = 'customer' | 'employee' | 'admin' | 'super_admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  mobile: string;
  dob: string;
  address: string;
  role: UserRole;
  emailVerified: boolean;
  mobileVerified: boolean;
  twoFactorEnabled: boolean;
  status: 'active' | 'suspended';
  authProvider: 'google' | 'server_otp';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  division: string;
}

export interface ProductItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  division: string;
  description: string;
  price: number;
  stock: number;
  rating: number;
  imageUrl: string;
  featured: boolean;
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
}

export interface OrderItem {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  itemsSummary: string;
  itemCount: number;
  couponCode?: string;
  subtotal: number;
  discount: number;
  total: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'refund_requested' | 'refunded';
  paymentMethod: 'card_sandbox' | 'upi_sandbox' | 'netbanking_sandbox' | 'corporate_invoice';
  createdAtLabel: string;
}

export interface TransactionItem {
  id: string;
  userId: string;
  orderId: string;
  receiptNumber: string;
  amount: number;
  currency: string;
  gateway: string;
  methodLabel: string;
  status: 'captured' | 'pending' | 'flagged' | 'declined' | 'refunded';
  riskScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  riskAdvisory: string;
  createdAtLabel: string;
}

export interface RefundItem {
  id: string;
  userId: string;
  orderId: string;
  transactionId: string;
  amount: number;
  reason: string;
  status: 'requested' | 'approved' | 'rejected' | 'processed';
  createdAtLabel: string;
}

export interface NotificationEntry {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'payment' | 'order' | 'security' | 'system';
  read: boolean;
  createdAtLabel: string;
}

export interface SupportTicketItem {
  id: string;
  userId: string;
  subject: string;
  category: 'billing' | 'order' | 'technical' | 'account' | 'fraud_review';
  priority: 'low' | 'medium' | 'high';
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  adminReply: string;
  createdAtLabel: string;
}

export interface EmployeeItem {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  department: string;
  designation: string;
  attendanceRate: number;
  leaveBalance: number;
  monthlyPayrollInr: number;
  assignedTask: string;
  performanceScore: number;
  status: 'active' | 'on_leave' | 'inactive';
}

export interface AuditLogItem {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  resource: string;
  details: string;
  createdAtLabel: string;
}

export interface SiteContentItem {
  id: string;
  sectionKey: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
}

export interface ReviewItem {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAtLabel: string;
}
