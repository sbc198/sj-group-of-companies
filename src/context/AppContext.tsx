import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ACTIVE_COUPONS,
  INITIAL_CATEGORIES,
  INITIAL_EMPLOYEES,
  INITIAL_PRODUCTS,
  INITIAL_SITE_CONTENT,
} from '../data/seedCatalog';
import {
  OperationType,
  auth,
  db,
  googleAuthProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  AuditLogItem,
  CartItem,
  CategoryItem,
  EmployeeItem,
  NotificationEntry,
  OrderItem,
  PageRoute,
  ProductItem,
  RefundItem,
  ReviewItem,
  SiteContentItem,
  SupportTicketItem,
  TransactionItem,
  UserProfile,
  UserRole,
} from '../types/sj';

interface AppContextValue {
  route: PageRoute;
  setRoute: (route: PageRoute) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  currentUser: UserProfile | null;
  serverBearerToken: string | null;
  setServerSession: (token: string, user: UserProfile) => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  products: ProductItem[];
  categories: CategoryItem[];
  siteContent: SiteContentItem[];
  reviews: ReviewItem[];
  cart: CartItem[];
  wishlist: string[];
  addToCart: (product: ProductItem, qty?: number) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  orders: OrderItem[];
  transactions: TransactionItem[];
  refunds: RefundItem[];
  notifications: NotificationEntry[];
  supportTickets: SupportTicketItem[];
  allUsers: UserProfile[];
  employees: EmployeeItem[];
  auditLogs: AuditLogItem[];
  toast: { type: 'success' | 'error' | 'info'; text: string } | null;
  showToast: (type: 'success' | 'error' | 'info', text: string) => void;
  updateProfileDetails: (patch: {
    fullName: string;
    mobile: string;
    dob: string;
    address: string;
    twoFactorEnabled: boolean;
  }) => Promise<void>;
  placeOrderWithPayment: (params: {
    shippingAddress: string;
    paymentMethod: OrderItem['paymentMethod'];
    couponCode?: string;
    simulateDecline?: boolean;
  }) => Promise<{ order: OrderItem; transaction: TransactionItem } | null>;
  requestRefund: (params: { orderId: string; transactionId: string; amount: number; reason: string }) => Promise<void>;
  markNotificationRead: (notifId: string) => Promise<void>;
  createSupportTicket: (params: {
    subject: string;
    category: SupportTicketItem['category'];
    priority: SupportTicketItem['priority'];
    message: string;
  }) => Promise<void>;
  submitReview: (params: { productId: string; rating: number; comment: string }) => Promise<void>;
  submitContactLead: (params: {
    name: string;
    email: string;
    phone: string;
    division: string;
    message: string;
  }) => Promise<void>;
  adminUpdateOrderStatus: (orderId: string, status: OrderItem['status']) => Promise<void>;
  adminResolveRefund: (refundId: string, status: 'approved' | 'rejected' | 'processed') => Promise<void>;
  adminUpsertProduct: (product: ProductItem) => Promise<void>;
  adminUpsertEmployee: (employee: EmployeeItem) => Promise<void>;
  adminUpdateSiteContent: (content: SiteContentItem) => Promise<void>;
  adminReplyTicket: (ticketId: string, status: SupportTicketItem['status'], adminReply: string) => Promise<void>;
  adminUpdateUserRole: (uid: string, role: UserRole, status: 'active' | 'suspended') => Promise<void>;
  seedFirestoreCatalog: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const ADMIN_EMAIL = 'cshashank2008@gmail.com';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function formatTs(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
  return new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<PageRoute>('home');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [serverBearerToken, setServerBearerToken] = useState<string | null>(null);

  const [products, setProducts] = useState<ProductItem[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<CategoryItem[]>(INITIAL_CATEGORIES);
  const [siteContent, setSiteContent] = useState<SiteContentItem[]>(INITIAL_SITE_CONTENT);
  const [reviews, setReviews] = useState<ReviewItem[]>([
    {
      id: 'rev_seed_1',
      productId: 'prod_sj_pos_pro',
      userId: 'seed_user_1',
      authorName: 'Vikramjit Sethi, Retail Director',
      rating: 5,
      comment: 'Deployed across 48 retail counters with consistent sub-second NFC and UPI QR settlement.',
      createdAtLabel: 'Nov 2026',
    },
  ]);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>(['prod_sj_bio_key']);

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [refunds, setRefunds] = useState<RefundItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationEntry[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicketItem[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>(INITIAL_EMPLOYEES);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error' | 'info', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser && fbUser.emailVerified) {
        try {
          const userRef = doc(db, 'users', fbUser.uid);
          const snap = await getDoc(userRef);
          const isBootAdmin = fbUser.email === ADMIN_EMAIL;
          if (!snap.exists()) {
            const newProfile: UserProfile = {
              uid: fbUser.uid,
              fullName: fbUser.displayName || 'SJ Enterprise Member',
              email: fbUser.email || '',
              mobile: fbUser.phoneNumber || '',
              dob: '',
              address: '',
              role: isBootAdmin ? 'super_admin' : 'customer',
              emailVerified: fbUser.emailVerified,
              mobileVerified: Boolean(fbUser.phoneNumber),
              twoFactorEnabled: false,
              status: 'active',
              authProvider: 'google',
            };
            await setDoc(userRef, {
              uid: newProfile.uid,
              fullName: newProfile.fullName,
              email: newProfile.email,
              mobile: newProfile.mobile,
              dob: newProfile.dob,
              address: newProfile.address,
              role: newProfile.role,
              emailVerified: newProfile.emailVerified,
              mobileVerified: newProfile.mobileVerified,
              twoFactorEnabled: newProfile.twoFactorEnabled,
              status: newProfile.status,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setCurrentUser(newProfile);
          } else {
            const data = snap.data();
            setCurrentUser({
              uid: fbUser.uid,
              fullName: String(data.fullName || fbUser.displayName || 'SJ Member'),
              email: String(data.email || fbUser.email || ''),
              mobile: String(data.mobile || ''),
              dob: String(data.dob || ''),
              address: String(data.address || ''),
              role: (isBootAdmin ? 'super_admin' : data.role || 'customer') as UserRole,
              emailVerified: Boolean(data.emailVerified ?? fbUser.emailVerified),
              mobileVerified: Boolean(data.mobileVerified),
              twoFactorEnabled: Boolean(data.twoFactorEnabled),
              status: (data.status || 'active') as 'active' | 'suspended',
              authProvider: 'google',
            });
          }
        } catch (err) {
          console.error('Error loading user profile:', err);
        }
      } else if (!serverBearerToken) {
        setCurrentUser(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [serverBearerToken]);

  // Public Firestore listeners (products, categories, siteContent, reviews)
  useEffect(() => {
    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        if (!snap.empty) {
          setProducts(
            snap.docs.map((d) => ({
              id: d.id,
              sku: String(d.data().sku || ''),
              name: String(d.data().name || ''),
              category: String(d.data().category || ''),
              division: String(d.data().division || ''),
              description: String(d.data().description || ''),
              price: Number(d.data().price || 0),
              stock: Number(d.data().stock || 0),
              rating: Number(d.data().rating || 4.5),
              imageUrl: String(d.data().imageUrl || ''),
              featured: Boolean(d.data().featured),
            }))
          );
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'products')
    );

    const unsubCategories = onSnapshot(
      collection(db, 'categories'),
      (snap) => {
        if (!snap.empty) {
          setCategories(
            snap.docs.map((d) => ({
              id: d.id,
              name: String(d.data().name || ''),
              slug: String(d.data().slug || ''),
              division: String(d.data().division || ''),
            }))
          );
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'categories')
    );

    const unsubContent = onSnapshot(
      collection(db, 'siteContent'),
      (snap) => {
        if (!snap.empty) {
          setSiteContent(
            snap.docs.map((d) => ({
              id: d.id,
              sectionKey: String(d.data().sectionKey || ''),
              headline: String(d.data().headline || ''),
              subheadline: String(d.data().subheadline || ''),
              ctaLabel: String(d.data().ctaLabel || ''),
            }))
          );
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'siteContent')
    );

    const unsubReviews = onSnapshot(
      collection(db, 'reviews'),
      (snap) => {
        if (!snap.empty) {
          setReviews(
            snap.docs.map((d) => ({
              id: d.id,
              productId: String(d.data().productId || ''),
              userId: String(d.data().userId || ''),
              authorName: String(d.data().authorName || ''),
              rating: Number(d.data().rating || 5),
              comment: String(d.data().comment || ''),
              createdAtLabel: formatTs(d.data().createdAt),
            }))
          );
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reviews')
    );

    return () => {
      unsubProducts();
      unsubCategories();
      unsubContent();
      unsubReviews();
    };
  }, []);

  // Authenticated & Verified Firestore listeners for private PII collections
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified || !currentUser) {
      return;
    }

    const isSuperAdmin = firebaseUser.email === ADMIN_EMAIL || currentUser.role === 'super_admin' || currentUser.role === 'admin';
    const uid = firebaseUser.uid;

    const ordersQuery = isSuperAdmin
      ? collection(db, 'orders')
      : query(collection(db, 'orders'), where('userId', '==', uid));
    const txQuery = isSuperAdmin
      ? collection(db, 'transactions')
      : query(collection(db, 'transactions'), where('userId', '==', uid));
    const refundsQuery = isSuperAdmin
      ? collection(db, 'refunds')
      : query(collection(db, 'refunds'), where('userId', '==', uid));
    const notifQuery = isSuperAdmin
      ? collection(db, 'notifications')
      : query(collection(db, 'notifications'), where('userId', '==', uid));
    const ticketsQuery = isSuperAdmin
      ? collection(db, 'supportTickets')
      : query(collection(db, 'supportTickets'), where('userId', '==', uid));

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        ordersQuery,
        (snap) => {
          setOrders(
            snap.docs.map((d) => ({
              id: d.id,
              userId: String(d.data().userId || ''),
              customerName: String(d.data().customerName || ''),
              customerEmail: String(d.data().customerEmail || ''),
              shippingAddress: String(d.data().shippingAddress || ''),
              itemsSummary: String(d.data().itemsSummary || ''),
              itemCount: Number(d.data().itemCount || 1),
              couponCode: d.data().couponCode ? String(d.data().couponCode) : undefined,
              subtotal: Number(d.data().subtotal || 0),
              discount: Number(d.data().discount || 0),
              total: Number(d.data().total || 0),
              status: (d.data().status || 'confirmed') as OrderItem['status'],
              paymentMethod: (d.data().paymentMethod || 'upi_sandbox') as OrderItem['paymentMethod'],
              createdAtLabel: formatTs(d.data().createdAt),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
      )
    );

    unsubs.push(
      onSnapshot(
        txQuery,
        (snap) => {
          setTransactions(
            snap.docs.map((d) => ({
              id: d.id,
              userId: String(d.data().userId || ''),
              orderId: String(d.data().orderId || ''),
              receiptNumber: String(d.data().receiptNumber || ''),
              amount: Number(d.data().amount || 0),
              currency: String(d.data().currency || 'INR'),
              gateway: String(d.data().gateway || 'SJ Pay Sandbox'),
              methodLabel: String(d.data().methodLabel || ''),
              status: (d.data().status || 'captured') as TransactionItem['status'],
              riskScore: Number(d.data().riskScore || 10),
              riskLevel: (d.data().riskLevel || 'low') as TransactionItem['riskLevel'],
              riskAdvisory: String(d.data().riskAdvisory || ''),
              createdAtLabel: formatTs(d.data().createdAt),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
      )
    );

    unsubs.push(
      onSnapshot(
        refundsQuery,
        (snap) => {
          setRefunds(
            snap.docs.map((d) => ({
              id: d.id,
              userId: String(d.data().userId || ''),
              orderId: String(d.data().orderId || ''),
              transactionId: String(d.data().transactionId || ''),
              amount: Number(d.data().amount || 0),
              reason: String(d.data().reason || ''),
              status: (d.data().status || 'requested') as RefundItem['status'],
              createdAtLabel: formatTs(d.data().createdAt),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'refunds')
      )
    );

    unsubs.push(
      onSnapshot(
        notifQuery,
        (snap) => {
          setNotifications(
            snap.docs.map((d) => ({
              id: d.id,
              userId: String(d.data().userId || ''),
              title: String(d.data().title || ''),
              message: String(d.data().message || ''),
              category: (d.data().category || 'system') as NotificationEntry['category'],
              read: Boolean(d.data().read),
              createdAtLabel: formatTs(d.data().createdAt),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
      )
    );

    unsubs.push(
      onSnapshot(
        ticketsQuery,
        (snap) => {
          setSupportTickets(
            snap.docs.map((d) => ({
              id: d.id,
              userId: String(d.data().userId || ''),
              subject: String(d.data().subject || ''),
              category: (d.data().category || 'technical') as SupportTicketItem['category'],
              priority: (d.data().priority || 'medium') as SupportTicketItem['priority'],
              message: String(d.data().message || ''),
              status: (d.data().status || 'open') as SupportTicketItem['status'],
              adminReply: String(d.data().adminReply || ''),
              createdAtLabel: formatTs(d.data().createdAt),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'supportTickets')
      )
    );

    if (firebaseUser.email === ADMIN_EMAIL) {
      unsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => {
            setAllUsers(
              snap.docs.map((d) => ({
                uid: d.id,
                fullName: String(d.data().fullName || ''),
                email: String(d.data().email || ''),
                mobile: String(d.data().mobile || ''),
                dob: String(d.data().dob || ''),
                address: String(d.data().address || ''),
                role: (d.data().role || 'customer') as UserRole,
                emailVerified: Boolean(d.data().emailVerified),
                mobileVerified: Boolean(d.data().mobileVerified),
                twoFactorEnabled: Boolean(d.data().twoFactorEnabled),
                status: (d.data().status || 'active') as 'active' | 'suspended',
                authProvider: 'google',
              }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'users')
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'employees'),
          (snap) => {
            if (!snap.empty) {
              setEmployees(
                snap.docs.map((d) => ({
                  id: d.id,
                  employeeCode: String(d.data().employeeCode || ''),
                  fullName: String(d.data().fullName || ''),
                  email: String(d.data().email || ''),
                  department: String(d.data().department || ''),
                  designation: String(d.data().designation || ''),
                  attendanceRate: Number(d.data().attendanceRate || 95),
                  leaveBalance: Number(d.data().leaveBalance || 12),
                  monthlyPayrollInr: Number(d.data().monthlyPayrollInr || 100000),
                  assignedTask: String(d.data().assignedTask || ''),
                  performanceScore: Number(d.data().performanceScore || 90),
                  status: (d.data().status || 'active') as EmployeeItem['status'],
                }))
              );
            }
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'employees')
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'auditLogs'),
          (snap) => {
            setAuditLogs(
              snap.docs.map((d) => ({
                id: d.id,
                actorUid: String(d.data().actorUid || ''),
                actorEmail: String(d.data().actorEmail || ''),
                action: String(d.data().action || ''),
                resource: String(d.data().resource || ''),
                details: String(d.data().details || ''),
                createdAtLabel: formatTs(d.data().createdAt),
              }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'auditLogs')
        )
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser, currentUser?.role]);

  const setServerSession = (token: string, user: UserProfile) => {
    setServerBearerToken(token);
    setCurrentUser(user);
    setRoute('customer-dashboard');
  };

  const signInWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      if (result.user) {
        showToast('success', `Signed in as ${result.user.displayName || result.user.email}`);
        setRoute(result.user.email === ADMIN_EMAIL ? 'admin-dashboard' : 'customer-dashboard');
      }
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Google Sign-In cancelled or failed.');
    }
  };

  const logout = async () => {
    setServerBearerToken(null);
    setCurrentUser(null);
    setOrders([]);
    setTransactions([]);
    setRefunds([]);
    setNotifications([]);
    setSupportTickets([]);
    if (auth.currentUser) {
      await signOut(auth);
    }
    showToast('info', 'Signed out securely.');
    setRoute('home');
  };

  const logAudit = async (action: string, resource: string, details: string) => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const logId = makeId('log');
    try {
      await setDoc(doc(db, 'auditLogs', logId), {
        id: logId,
        actorUid: firebaseUser.uid,
        actorEmail: firebaseUser.email || 'verified-user',
        action: action.slice(0, 100),
        resource: resource.slice(0, 100),
        details: details.slice(0, 400),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Audit log write skipped:', err);
    }
  };

  const addToCart = (product: ProductItem, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(product.stock, i.quantity + qty) }
            : i
        );
      }
      return [...prev, { product, quantity: Math.min(product.stock, qty) }];
    });
    showToast('success', `${product.name} added to order bag.`);
  };

  const updateCartQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, quantity: Math.min(i.product.stock, qty) } : i
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const updateProfileDetails = async (patch: {
    fullName: string;
    mobile: string;
    dob: string;
    address: string;
    twoFactorEnabled: boolean;
  }) => {
    if (!currentUser) return;
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          fullName: patch.fullName.trim(),
          mobile: patch.mobile.trim(),
          dob: patch.dob.trim(),
          address: patch.address.trim(),
          twoFactorEnabled: patch.twoFactorEnabled,
          updatedAt: serverTimestamp(),
        });
        await logAudit('PROFILE_UPDATE', `users/${firebaseUser.uid}`, 'Updated account profile and security preferences');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }
    setCurrentUser((prev) => (prev ? { ...prev, ...patch } : prev));
    showToast('success', 'Profile and security preferences updated.');
  };

  const placeOrderWithPayment = async (params: {
    shippingAddress: string;
    paymentMethod: OrderItem['paymentMethod'];
    couponCode?: string;
    simulateDecline?: boolean;
  }) => {
    if (!currentUser) {
      showToast('error', 'Please sign in before placing an order.');
      setRoute('login');
      return null;
    }
    if (cart.length === 0) {
      showToast('error', 'Your order bag is empty.');
      return null;
    }

    const subtotal = cart.reduce((acc, i) => acc + i.product.price * i.quantity, 0);
    const cleanCoupon = (params.couponCode || '').trim().toUpperCase();
    const coupon = ACTIVE_COUPONS[cleanCoupon];
    const discount = coupon ? Math.round((subtotal * coupon.discountPercent) / 100) : 0;
    const total = Math.max(1, subtotal - discount);
    const orderId = makeId('ord');

    // Step 1: Create compliant payment intent on backend
    const intentRes = await fetch('/api/payments/create-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: total,
        currency: 'INR',
        method: params.paymentMethod,
        orderId,
      }),
    });
    const intentData = await intentRes.json();
    if (!intentRes.ok) {
      showToast('error', intentData.error || 'Could not initialize payment intent.');
      return null;
    }

    // Step 2: Capture payment + AI Fraud Risk Indicator on backend
    const captureRes = await fetch('/api/payments/capture', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intentId: intentData.intentId,
        signature: intentData.signature,
        simulateDecline: params.simulateDecline,
        avgAmount: 35000,
        recentTxCount: transactions.length,
      }),
    });
    const captureData = await captureRes.json();
    if (!captureRes.ok) {
      showToast('error', captureData.error || 'Payment capture failed.');
      return null;
    }

    const txId = String(captureData.transactionId || makeId('tx'));
    const methodLabel =
      params.paymentMethod === 'upi_sandbox'
        ? 'UPI Sandbox'
        : params.paymentMethod === 'card_sandbox'
          ? 'Corporate Card Sandbox'
          : params.paymentMethod === 'netbanking_sandbox'
            ? 'NetBanking Sandbox'
            : 'Corporate Invoice';

    const orderStatus: OrderItem['status'] =
      captureData.status === 'declined' ? 'cancelled' : captureData.status === 'flagged' ? 'pending' : 'confirmed';

    const itemsSummary = cart.map((i) => `${i.product.name} × ${i.quantity}`).join(', ').slice(0, 480);
    const itemCount = cart.reduce((acc, i) => acc + i.quantity, 0);

    const newOrder: OrderItem = {
      id: orderId,
      userId: currentUser.uid,
      customerName: currentUser.fullName,
      customerEmail: currentUser.email,
      shippingAddress: params.shippingAddress,
      itemsSummary,
      itemCount,
      ...(cleanCoupon ? { couponCode: cleanCoupon } : {}),
      subtotal,
      discount,
      total,
      status: orderStatus,
      paymentMethod: params.paymentMethod,
      createdAtLabel: formatTs(null),
    };

    const newTx: TransactionItem = {
      id: txId,
      userId: currentUser.uid,
      orderId,
      receiptNumber: String(captureData.receiptNumber),
      amount: total,
      currency: 'INR',
      gateway: String(captureData.gateway),
      methodLabel,
      status: captureData.status,
      riskScore: Number(captureData.riskScore),
      riskLevel: captureData.riskLevel,
      riskAdvisory: String(captureData.riskAdvisory),
      createdAtLabel: formatTs(null),
    };

    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await setDoc(doc(db, 'orders', orderId), {
          id: orderId,
          userId: firebaseUser.uid,
          customerName: newOrder.customerName,
          customerEmail: newOrder.customerEmail,
          shippingAddress: newOrder.shippingAddress,
          itemsSummary: newOrder.itemsSummary,
          itemCount: newOrder.itemCount,
          ...(cleanCoupon ? { couponCode: cleanCoupon } : {}),
          subtotal: newOrder.subtotal,
          discount: newOrder.discount,
          total: newOrder.total,
          status: newOrder.status,
          paymentMethod: newOrder.paymentMethod,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await setDoc(doc(db, 'transactions', txId), {
          id: txId,
          userId: firebaseUser.uid,
          orderId,
          receiptNumber: newTx.receiptNumber,
          amount: newTx.amount,
          currency: newTx.currency,
          gateway: newTx.gateway,
          methodLabel: newTx.methodLabel,
          status: newTx.status,
          riskScore: newTx.riskScore,
          riskLevel: newTx.riskLevel,
          riskAdvisory: newTx.riskAdvisory,
          createdAt: serverTimestamp(),
        });

        const notifId = makeId('notif');
        await setDoc(doc(db, 'notifications', notifId), {
          id: notifId,
          userId: firebaseUser.uid,
          title: captureData.status === 'declined' ? 'Payment Declined' : `Order Confirmed (${newTx.receiptNumber})`,
          message: `Amount ₹${total.toLocaleString('en-IN')} · ${newTx.riskAdvisory}`,
          category: 'payment',
          read: false,
          createdAt: serverTimestamp(),
        });

        await logAudit('ORDER_PAYMENT', `orders/${orderId}`, `Order ${orderId} status=${orderStatus} risk=${newTx.riskScore}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
      }
    } else {
      setOrders((prev) => [newOrder, ...prev]);
      setTransactions((prev) => [newTx, ...prev]);
      setNotifications((prev) => [
        {
          id: makeId('notif'),
          userId: currentUser.uid,
          title: `Receipt ${newTx.receiptNumber}`,
          message: `Amount ₹${total.toLocaleString('en-IN')} · ${newTx.riskAdvisory}`,
          category: 'payment',
          read: false,
          createdAtLabel: formatTs(null),
        },
        ...prev,
      ]);
    }

    if (captureData.status !== 'declined') {
      clearCart();
      showToast('success', `Order placed! Digital receipt ${newTx.receiptNumber} issued.`);
    } else {
      showToast('error', 'Sandbox payment was declined as requested.');
    }

    return { order: newOrder, transaction: newTx };
  };

  const requestRefund = async (params: {
    orderId: string;
    transactionId: string;
    amount: number;
    reason: string;
  }) => {
    if (!currentUser) return;
    const refundId = makeId('ref');
    const entry: RefundItem = {
      id: refundId,
      userId: currentUser.uid,
      orderId: params.orderId,
      transactionId: params.transactionId,
      amount: params.amount,
      reason: params.reason,
      status: 'requested',
      createdAtLabel: formatTs(null),
    };

    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await setDoc(doc(db, 'refunds', refundId), {
          id: refundId,
          userId: firebaseUser.uid,
          orderId: params.orderId,
          transactionId: params.transactionId,
          amount: params.amount,
          reason: params.reason.trim(),
          status: 'requested',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await logAudit('REFUND_REQUEST', `refunds/${refundId}`, `Refund requested for order ${params.orderId}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `refunds/${refundId}`);
      }
    } else {
      setRefunds((prev) => [entry, ...prev]);
    }
    showToast('success', 'Refund request submitted for review.');
  };

  const markNotificationRead = async (notifId: string) => {
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'notifications', notifId), { read: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `notifications/${notifId}`);
      }
    } else {
      setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
    }
  };

  const createSupportTicket = async (params: {
    subject: string;
    category: SupportTicketItem['category'];
    priority: SupportTicketItem['priority'];
    message: string;
  }) => {
    if (!currentUser) return;
    const ticketId = makeId('tkt');
    const item: SupportTicketItem = {
      id: ticketId,
      userId: currentUser.uid,
      subject: params.subject,
      category: params.category,
      priority: params.priority,
      message: params.message,
      status: 'open',
      adminReply: '',
      createdAtLabel: formatTs(null),
    };
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await setDoc(doc(db, 'supportTickets', ticketId), {
          id: ticketId,
          userId: firebaseUser.uid,
          subject: params.subject.trim(),
          category: params.category,
          priority: params.priority,
          message: params.message.trim(),
          status: 'open',
          adminReply: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `supportTickets/${ticketId}`);
      }
    } else {
      setSupportTickets((prev) => [item, ...prev]);
    }
    showToast('success', 'Support ticket opened.');
  };

  const submitReview = async (params: { productId: string; rating: number; comment: string }) => {
    if (!currentUser) {
      showToast('error', 'Please sign in to submit a verified review.');
      return;
    }
    const reviewId = makeId('rev');
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await setDoc(doc(db, 'reviews', reviewId), {
          id: reviewId,
          productId: params.productId,
          userId: firebaseUser.uid,
          authorName: currentUser.fullName,
          rating: params.rating,
          comment: params.comment.trim(),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `reviews/${reviewId}`);
      }
    } else {
      setReviews((prev) => [
        {
          id: reviewId,
          productId: params.productId,
          userId: currentUser.uid,
          authorName: currentUser.fullName,
          rating: params.rating,
          comment: params.comment.trim(),
          createdAtLabel: formatTs(null),
        },
        ...prev,
      ]);
    }
    showToast('success', 'Thank you for your product review.');
  };

  const submitContactLead = async (params: {
    name: string;
    email: string;
    phone: string;
    division: string;
    message: string;
  }) => {
    const leadId = makeId('lead');
    try {
      await setDoc(doc(db, 'leads', leadId), {
        id: leadId,
        name: params.name.trim(),
        email: params.email.trim(),
        phone: params.phone.trim(),
        division: params.division,
        message: params.message.trim(),
        createdAt: serverTimestamp(),
      });
      showToast('success', 'Inquiry submitted to SJ Group Enterprise Relations.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `leads/${leadId}`);
    }
  };

  const adminUpdateOrderStatus = async (orderId: string, status: OrderItem['status']) => {
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'orders', orderId), { status, updatedAt: serverTimestamp() });
        await logAudit('ADMIN_ORDER_STATUS', `orders/${orderId}`, `Updated status to ${status}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
      }
    }
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    showToast('success', `Order ${orderId} updated to ${status}.`);
  };

  const adminResolveRefund = async (refundId: string, status: 'approved' | 'rejected' | 'processed') => {
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'refunds', refundId), { status, updatedAt: serverTimestamp() });
        await logAudit('ADMIN_REFUND_DECISION', `refunds/${refundId}`, `Refund status set to ${status}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `refunds/${refundId}`);
      }
    }
    setRefunds((prev) => prev.map((r) => (r.id === refundId ? { ...r, status } : r)));
    showToast('success', `Refund ${refundId} marked as ${status}.`);
  };

  const adminUpsertProduct = async (product: ProductItem) => {
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await setDoc(doc(db, 'products', product.id), {
          ...product,
          updatedAt: serverTimestamp(),
        });
        await logAudit('ADMIN_PRODUCT_UPSERT', `products/${product.id}`, `Saved product ${product.sku}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `products/${product.id}`);
      }
    }
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      return exists ? prev.map((p) => (p.id === product.id ? product : p)) : [product, ...prev];
    });
    showToast('success', `Product ${product.name} saved.`);
  };

  const adminUpsertEmployee = async (employee: EmployeeItem) => {
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await setDoc(doc(db, 'employees', employee.id), {
          ...employee,
          updatedAt: serverTimestamp(),
        });
        await logAudit('ADMIN_EMPLOYEE_UPSERT', `employees/${employee.id}`, `Updated ${employee.employeeCode}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `employees/${employee.id}`);
      }
    }
    setEmployees((prev) => {
      const exists = prev.some((e) => e.id === employee.id);
      return exists ? prev.map((e) => (e.id === employee.id ? employee : e)) : [employee, ...prev];
    });
    showToast('success', `Employee ${employee.fullName} saved.`);
  };

  const adminUpdateSiteContent = async (content: SiteContentItem) => {
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await setDoc(doc(db, 'siteContent', content.id), {
          ...content,
          updatedAt: serverTimestamp(),
        });
        await logAudit('ADMIN_CMS_UPDATE', `siteContent/${content.id}`, `Updated ${content.sectionKey}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `siteContent/${content.id}`);
      }
    }
    setSiteContent((prev) => prev.map((s) => (s.id === content.id ? content : s)));
    showToast('success', 'Website content updated.');
  };

  const adminReplyTicket = async (ticketId: string, status: SupportTicketItem['status'], adminReply: string) => {
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'supportTickets', ticketId), {
          status,
          adminReply: adminReply.trim(),
          updatedAt: serverTimestamp(),
        });
        await logAudit('ADMIN_TICKET_REPLY', `supportTickets/${ticketId}`, `Ticket ${status}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `supportTickets/${ticketId}`);
      }
    }
    setSupportTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status, adminReply } : t)));
    showToast('success', 'Ticket updated.');
  };

  const adminUpdateUserRole = async (uid: string, role: UserRole, status: 'active' | 'suspended') => {
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'users', uid), {
          role,
          status,
          updatedAt: serverTimestamp(),
        });
        await logAudit('ADMIN_USER_RBAC', `users/${uid}`, `Role=${role} Status=${status}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }
    setAllUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, role, status } : u)));
    showToast('success', 'User permissions updated.');
  };

  const seedFirestoreCatalog = async () => {
    if (!firebaseUser || firebaseUser.email !== ADMIN_EMAIL) {
      showToast('error', 'Admin privileges required to synchronize catalog.');
      return;
    }
    try {
      for (const cat of INITIAL_CATEGORIES) {
        await setDoc(doc(db, 'categories', cat.id), cat);
      }
      for (const prod of INITIAL_PRODUCTS) {
        await setDoc(doc(db, 'products', prod.id), { ...prod, updatedAt: serverTimestamp() });
      }
      for (const emp of INITIAL_EMPLOYEES) {
        await setDoc(doc(db, 'employees', emp.id), { ...emp, updatedAt: serverTimestamp() });
      }
      for (const block of INITIAL_SITE_CONTENT) {
        await setDoc(doc(db, 'siteContent', block.id), { ...block, updatedAt: serverTimestamp() });
      }
      await logAudit('ADMIN_SEED_CATALOG', 'products,categories,employees', 'Synchronized enterprise baseline to Firestore');
      showToast('success', 'Catalog, employees, and website content synchronized to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  };

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      setRoute,
      theme,
      toggleTheme,
      authReady,
      firebaseUser,
      currentUser,
      serverBearerToken,
      setServerSession,
      signInWithGoogle,
      logout,
      products,
      categories,
      siteContent,
      reviews,
      cart,
      wishlist,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      toggleWishlist,
      orders,
      transactions,
      refunds,
      notifications,
      supportTickets,
      allUsers,
      employees,
      auditLogs,
      toast,
      showToast,
      updateProfileDetails,
      placeOrderWithPayment,
      requestRefund,
      markNotificationRead,
      createSupportTicket,
      submitReview,
      submitContactLead,
      adminUpdateOrderStatus,
      adminResolveRefund,
      adminUpsertProduct,
      adminUpsertEmployee,
      adminUpdateSiteContent,
      adminReplyTicket,
      adminUpdateUserRole,
      seedFirestoreCatalog,
    }),
    [
      route,
      theme,
      authReady,
      firebaseUser,
      currentUser,
      serverBearerToken,
      products,
      categories,
      siteContent,
      reviews,
      cart,
      wishlist,
      orders,
      transactions,
      refunds,
      notifications,
      supportTickets,
      allUsers,
      employees,
      auditLogs,
      toast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
