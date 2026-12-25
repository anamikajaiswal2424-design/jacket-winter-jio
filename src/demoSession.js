const checkoutStorageKey = 'storefront-demo-checkout'

export function readSession(key) {
  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeSession(key, value) {
  try {
    window.sessionStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

export function readDemoCheckout() {
  try {
    const draft = JSON.parse(readSession(checkoutStorageKey))
    return draft?.quantities && (draft.source === 'cart' || draft.source === 'product') ? draft : null
  } catch {
    return null
  }
}

export function saveDemoCheckout(draft) {
  return writeSession(checkoutStorageKey, JSON.stringify(draft))
}
