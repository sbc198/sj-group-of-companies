import { useMemo, useState } from 'react';
import {
  Heart,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ACTIVE_COUPONS } from '../data/seedCatalog';
import { OrderItem, ProductItem, TransactionItem } from '../types/sj';

export function EcommerceStore() {
  const {
    products,
    categories,
    reviews,
    cart,
    wishlist,
    addToCart,
    updateCartQty,
    removeFromCart,
    toggleWishlist,
    placeOrderWithPayment,
    submitReview,
    currentUser,
    setRoute,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortOrder, setSortOrder] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [activeProduct, setActiveProduct] = useState<ProductItem | null>(null);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Checkout state
  const [shippingAddress, setShippingAddress] = useState(
    currentUser?.address || 'Level 14, SJ Corporate Tower, BKC, Mumbai 400051'
  );
  const [couponInput, setCouponInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<OrderItem['paymentMethod']>('upi_sandbox');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [receiptResult, setReceiptResult] = useState<{
    order: OrderItem;
    transaction: TransactionItem;
  } | null>(null);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (wishlistOnly && !wishlist.includes(p.id)) return false;
        if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.division.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortOrder === 'price-asc') return a.price - b.price;
        if (sortOrder === 'price-desc') return b.price - a.price;
        return Number(b.featured) - Number(a.featured);
      });
  }, [products, wishlistOnly, wishlist, selectedCategory, searchQuery, sortOrder]);

  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const appliedCoupon = ACTIVE_COUPONS[couponInput.trim().toUpperCase()];
  const discount = appliedCoupon ? Math.round((subtotal * appliedCoupon.discountPercent) / 100) : 0;
  const total = Math.max(0, subtotal - discount);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutBusy(true);
    try {
      const res = await placeOrderWithPayment({
        shippingAddress,
        paymentMethod,
        couponCode: appliedCoupon ? couponInput.trim().toUpperCase() : undefined,
      });
      if (res) {
        setReceiptResult(res);
      }
    } finally {
      setCheckoutBusy(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[#C9A227]">SJ ENTERPRISE COMMERCE</p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mt-1">
            Commercial Hardware & Software Catalogue
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 max-w-2xl">
            Procure payment terminals, edge AI appliances, biometric security tokens, and enterprise software licenses with instant sandbox settlement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setWishlistOnly((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
              wishlistOnly
                ? 'bg-[#000080] text-white border-[#000080] dark:bg-[#C9A227] dark:text-[#071122] dark:border-[#C9A227]'
                : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Heart className="w-4 h-4" />
            <span className="tabular-nums">Wishlist ({wishlist.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold hover:bg-[#0B1D3A] dark:hover:bg-[#FFD700] transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">
              Order Bag ({cart.reduce((a, b) => a + b.quantity, 0)})
            </span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
          {['All', ...categories.map((c) => c.name)].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-white dark:bg-slate-800 text-[#000080] dark:text-[#FFD700] shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SKU, product, division..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
            aria-label="Sort products"
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="py-16 text-center border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-900 dark:text-white">No matching products found</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Adjust your category tab or clear the search filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
              setWishlistOnly(false);
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-[#000080] text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const wished = wishlist.includes(product.id);
            return (
              <article
                key={product.id}
                className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
              >
                <div>
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
                      className="absolute top-3 right-3 p-2 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-rose-600"
                    >
                      <Heart className={`w-4 h-4 ${wished ? 'fill-rose-600 text-rose-600' : ''}`} />
                    </button>
                  </div>

                  <div className="p-5">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{product.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{product.sku}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</span>
                    </div>

                    <h2 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white">
                      {product.name}
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                      {product.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-lg font-display font-bold text-[#000080] dark:text-[#FFD700] tabular-nums">
                      ₹{product.price.toLocaleString('en-IN')}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveProduct(product)}
                      className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 mt-0.5"
                    >
                      <Star className="w-3.5 h-3.5 text-[#C9A227] fill-[#C9A227]" />
                      <span className="tabular-nums">{product.rating.toFixed(1)} · Reviews</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() => addToCart(product, 1)}
                    className="px-4 py-2.5 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold hover:bg-[#0B1D3A] dark:hover:bg-[#FFD700] transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    Add to Bag
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Product Detail & Reviews Modal */}
      {activeProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs text-[#C9A227] font-medium">
                  {activeProduct.division} · {activeProduct.sku}
                </p>
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-1">
                  {activeProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveProduct(null)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <img
                src={activeProduct.imageUrl}
                alt={activeProduct.name}
                referrerPolicy="no-referrer"
                className="w-full aspect-[4/3] object-cover rounded-lg border border-slate-200 dark:border-slate-800"
              />
              <div className="flex flex-col justify-between">
                <div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeProduct.description}
                  </p>
                  <p className="mt-4 text-2xl font-display font-bold text-[#000080] dark:text-[#FFD700] tabular-nums">
                    ₹{activeProduct.price.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Available Inventory: {activeProduct.stock} units</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addToCart(activeProduct, 1);
                    setActiveProduct(null);
                    setCartOpen(true);
                  }}
                  className="mt-4 w-full py-2.5 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-xs font-semibold"
                >
                  Add to Bag & Checkout
                </button>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                Verified Customer Reviews
              </h4>
              <div className="space-y-3 mb-5">
                {reviews
                  .filter((r) => r.productId === activeProduct.id)
                  .map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {rev.authorName}
                        </span>
                        <span className="tabular-nums">{rev.rating}/5 · {rev.createdAtLabel}</span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{rev.comment}</p>
                    </div>
                  ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitReview({
                    productId: activeProduct.id,
                    rating: reviewRating,
                    comment: reviewComment,
                  });
                  setReviewComment('');
                }}
                className="space-y-3"
              >
                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Rating:</label>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Stars
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder={
                      currentUser ? 'Share deployment feedback...' : 'Sign in to submit a review...'
                    }
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#000080] text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Post Review
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Cart & Sandbox Checkout Slide-Over Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex justify-end">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full overflow-y-auto p-6 flex flex-col justify-between border-l border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Order Bag & Checkout
                </h3>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {receiptResult && (
                <div className="mt-4 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2">
                  <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    Digital Receipt Issued · {receiptResult.transaction.receiptNumber}
                  </p>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    Order #{receiptResult.order.id} — {receiptResult.order.status.toUpperCase()}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {receiptResult.transaction.riskAdvisory}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      setRoute('customer-dashboard');
                    }}
                    className="text-xs font-semibold text-[#000080] dark:text-[#FFD700] hover:underline"
                  >
                    View Order & Receipt in Dashboard
                  </button>
                </div>
              )}

              {cart.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400">Your order bag is empty.</p>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          ₹{item.product.price.toLocaleString('en-IN')} × {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.id, item.quantity - 1)}
                          className="p-1.5 rounded border border-slate-200 dark:border-slate-700"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-mono tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.id, item.quantity + 1)}
                          className="p-1.5 rounded border border-slate-200 dark:border-slate-700"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <form onSubmit={handleCheckout} className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4 mt-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Coupon Code (Try SJGROUP10 or ENTERPRISE15)
                  </label>
                  <div className="relative">
                    <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="SJGROUP10"
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono uppercase"
                    />
                  </div>
                  {appliedCoupon && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                      Applied: {appliedCoupon.label}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Delivery / Billing Address
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Authorized Sandbox Payment Rail
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as OrderItem['paymentMethod'])}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  >
                    <option value="upi_sandbox">UPI Sandbox Gateway</option>
                    <option value="card_sandbox">Corporate Card Sandbox (Tokenized)</option>
                    <option value="netbanking_sandbox">NetBanking Sandbox</option>
                    <option value="corporate_invoice">Corporate Net-30 Invoice</option>
                  </select>
                </div>

                <div className="space-y-1.5 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Coupon Discount</span>
                      <span className="font-mono tabular-nums">-₹{discount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-1">
                    <span>Total Payable</span>
                    <span className="font-mono tabular-nums text-[#000080] dark:text-[#FFD700]">
                      ₹{total.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={checkoutBusy}
                  className="w-full py-3 rounded-lg bg-[#000080] dark:bg-[#C9A227] text-white dark:text-[#071122] text-sm font-semibold disabled:opacity-50"
                >
                  {checkoutBusy ? 'Processing Sandbox Settlement...' : currentUser ? 'Pay & Place Order' : 'Sign In to Checkout'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
