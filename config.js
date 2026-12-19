// Shop-wide settings (same idea as ShopLedger's config.js)
module.exports = {
  shop: 'Easy Buy',
  defaultGstRate: 18,        // used when a product has no GST % set
  shippingGstRate: 18,
  defaultCreditLimit: 50000, // khata limit given to each new customer
  overdueDays: 30,
  coupons: {
    WELCOME5: { type: 'percent', value: 5, min: 5000 },
    FLAT500: { type: 'flat', value: 500, min: 10000 }
  }
};
