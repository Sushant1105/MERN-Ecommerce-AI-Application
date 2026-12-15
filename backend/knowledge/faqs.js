// knowledge/faqs.js
// Maintainable FAQ knowledge base grounded strictly in existing ShopMERN code and policies.
// Any policy not implemented in the codebase is explicitly marked as needing confirmation.

const faqs = [
  {
    id: 'faq-shipping',
    topic: 'shipping',
    title: 'Shipping Fees and Free Shipping Policy',
    confirmed: true,
    content: [
      'FAQ: Shipping Fees and Free Shipping Policy',
      'ShopMERN provides free shipping on orders over ₹999.',
      'For orders with an items total of ₹999 or below, a flat shipping fee of ₹99 applies.',
      'Verified from checkout order calculation logic in orderController.js.',
    ].join('\n'),
  },
  {
    id: 'faq-delivery',
    topic: 'delivery',
    title: 'Delivery Information and Order Tracking',
    confirmed: false,
    content: [
      'FAQ: Delivery Information and Order Tracking',
      'Customers provide a complete shipping address (street, city, state, and pincode) during checkout.',
      'Orders progress through statuses: processing, shipped, delivered, or cancelled, viewable on the My Orders page.',
      'Estimated delivery days, express shipping availability, and courier tracking links are not configured in the system and need confirmation from store support.',
    ].join('\n'),
  },
  {
    id: 'faq-returns',
    topic: 'returns',
    title: 'Return Policy',
    confirmed: false,
    content: [
      'FAQ: Return Policy',
      'No automated return window, return eligibility criteria, or return pickup workflow is currently implemented in ShopMERN.',
      'Return policy terms and return window details need confirmation from store support.',
    ].join('\n'),
  },
  {
    id: 'faq-refunds',
    topic: 'refunds',
    title: 'Refund Policy',
    confirmed: false,
    content: [
      'FAQ: Refund Policy',
      'Orders track paymentStatus values (pending, paid, failed), and cancelling a processing order restores product stock.',
      'However, specific refund timelines, refund eligibility rules, and payment reversal procedures are not implemented in the system and need confirmation from store support.',
    ].join('\n'),
  },
  {
    id: 'faq-cancellation',
    topic: 'cancellation',
    title: 'Order Cancellation Policy',
    confirmed: true,
    content: [
      'FAQ: Order Cancellation Policy',
      'Customers can cancel their own order from the My Orders page as long as its orderStatus is still "processing".',
      'Cancelling an order automatically restores reserved stock quantities back to the product catalog.',
      'Orders that have already moved to "shipped", "delivered", or "cancelled" cannot be cancelled online.',
    ].join('\n'),
  },
  {
    id: 'faq-payment-methods',
    topic: 'payment',
    title: 'Payment Methods',
    confirmed: true,
    content: [
      'FAQ: Payment Methods',
      'The Order model defines "COD" and "online" payment methods, and the checkout flow currently submits Cash on Delivery ("COD").',
      'Online card, UPI, or wallet payment gateway integration is not currently active at checkout and needs confirmation before online payments are used.',
    ].join('\n'),
  },
  {
    id: 'faq-cod',
    topic: 'cod',
    title: 'Cash on Delivery (COD)',
    confirmed: true,
    content: [
      'FAQ: Cash on Delivery (COD)',
      'Cash on Delivery (COD) is supported and active as the checkout payment option on ShopMERN.',
      'COD orders start with paymentStatus "pending" and orderStatus "processing".',
    ].join('\n'),
  },
  {
    id: 'faq-store-info',
    topic: 'store',
    title: 'General Store Information',
    confirmed: true,
    content: [
      'FAQ: General Store Information',
      'ShopMERN is an online e-commerce store selling products priced in Indian Rupees (INR / ₹).',
      'Available product categories are electronics, clothing, food, books, home, sports, beauty, toys, and other.',
      'Shoppers can browse and search products, sign up or log in with JWT authentication, manage a persistent shopping cart, place orders, and view or cancel processing orders.',
    ].join('\n'),
  },
]

module.exports = faqs
