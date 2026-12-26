export const homeUrl = '/'
export const productsUrl = '/#products'
export const cartUrl = '/mart/cart.php'
export const productPath = '/mart/product-details.php'
export const productUrl = (id) => `${productPath}?id=${id}`
export const checkoutSteps = [
  { id: 'address', label: 'Address', title: 'Delivery address', url: '/mart/address.php' },
  { id: 'summary', label: 'Summary & Payment', title: 'Order Summary & Payment', url: '/mart/order-summary.php' },
  { id: 'payment', label: 'Payment', title: 'Order Summary & Payment', url: '/mart/payment.php' },
]

export function filterUrl(label) {
  return label ? `/?${new URLSearchParams({ search: label })}#products` : productsUrl
}

export const infoUrls = {
  'Contact Us': '/mart/service/contact.php',
  'About Us': '/mart/service/about.php',
  'Join Us': '/mart/service/careers.php',
  'Pickup Points': '/mart/service/pickup-points.php',
  'FAQs': '/mart/service/faq.php',
  'Privacy Policy': '/mart/service/terms.php?selected=privacy_policy',
  'Pricing, Delivery, Return and Refund Policy': '/mart/service/terms.php?selected=refund_policy',
  'Terms and Conditions': '/mart/service/terms.php?selected=terms',
  'Disclaimer': '/mart/service/terms.php?selected=disclaimer',
}

export const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function productDiscount({ price, mrp }) {
  return Math.round((1 - price / mrp) * 100)
}
