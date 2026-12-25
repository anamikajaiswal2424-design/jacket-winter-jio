const pixelId = '1063264713385866'
let initialized = false

export function trackPaymentInfo(value) {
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
