const pixelId = import.meta.env.VITE_META_PIXEL_ID
let initialized = false

export function trackPaymentInfo(value) {
  if (!/^\d{10,20}$/.test(pixelId)) return
  if (!window.fbq) {
    function fbq(...args) {
      if (fbq.callMethod) fbq.callMethod(...args)
      else fbq.queue.push(args)
    }
    fbq.queue = []
    fbq.push = fbq
    fbq.loaded = true
    fbq.version = '2.0'
    window.fbq = window._fbq = fbq
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://connect.facebook.net/en_US/fbevents.js'
    document.head.appendChild(script)
  }
  if (!initialized) {
    window.fbq('init', pixelId)
    initialized = true
  }
  window.fbq('trackSingle', pixelId, 'AddPaymentInfo', { currency: 'INR', value })
}
