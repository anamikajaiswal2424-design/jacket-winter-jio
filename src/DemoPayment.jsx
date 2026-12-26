import { useEffect, useRef, useState } from 'react'
import { PhonePeIcon, ScanQrIcon } from './PaymentIcons'
import { trackPaymentInfo } from './paymentPixel'
import { checkoutSteps, productsUrl, rupees } from './routes'

const receiverName = 'Rahul Jitubhai'

async function post(path, body) {
  const response = await fetch('/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const data = await response.json()
  if (!response.ok || !data.success) throw new Error(data.error || 'Please try again.')
  return data
}

export default function Payment({ items, address, total, payment: saved, onCreated }) {
  const payment = saved?.prepared ? null : saved
  const preparation = useRef(null)
  const [ready, setReady] = useState(saved)
  const [preparing, setPreparing] = useState(!saved)
  const launchTimer = useRef(null)

  function prepare() {
    if (!preparation.current) {
      const cart = items.map(({ id, quantity, size }) => ({ id, quantity, size }))
      preparation.current = post('initiate-payment', { address, cart }).catch(error => {
        preparation.current = null
        throw error
      })
    }
    return preparation.current
  }

  useEffect(() => {
    if (saved) return
    let active = true
    prepare().then(order => {
      if (active && onCreated({ ...order, prepared: true })) setReady(order)
    }).catch(error => {
      if (active) setMessage(error.message)
    }).finally(() => {
      if (active) setPreparing(false)
    })
    return () => { active = false }
  }, [])

  useEffect(() => () => clearTimeout(launchTimer.current), [])
  const [method, setMethod] = useState(payment?.method ?? 'PhonePe')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [modalClosed, setModalClosed] = useState(false)
  useEffect(() => {
    if (!payment) return
    let active = true
    let timer
    async function check() {
      try {
        const result = await post('verify-payment', { txnid: payment.txnid, paymentToken: payment.paymentToken })
        if (!active) return
        if (result.status === 'success') { setReceipt(result); return }
        setMessage(result.error || 'Awaiting payment confirmation. If you have paid, keep this reference and do not pay again.')
        if (result.code === 'ORDER_EXPIRED') return
      } catch {
        if (active) setMessage('Verification is temporarily unavailable. If paid, do not pay again.')
      }
      if (active) timer = setTimeout(check, 3000)
    }
    check()
    return () => { active = false; clearTimeout(timer) }
  }, [payment])

  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!payment || receipt) return
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [payment, receipt])
  const seconds = Math.max(0, Math.ceil(((payment?.expiresAt ?? now) - now) / 1000))

  async function start() {
    setBusy(true)
    setMessage('')
    try {
      const data = ready || await prepare()
      if (Number(data.amount) !== total || data.expiresAt <= Date.now()) {
        setMessage('Order changed or expired. Go back and confirm your address again.')
        return
      }
      const order = { ...data, prepared: false, method }
      if (!onCreated(order)) return
      try { trackPaymentInfo(total) } catch { /* Analytics is optional. */ }
      if (method === 'Scan QR') return
      const intent = method === 'PhonePe' ? order.phonepeIntent : order.paytmIntent
      const scheme = method === 'PhonePe' ? 'phonepe://' : 'paytmmp://'
      if (intent?.startsWith(scheme)) {
        launchTimer.current = setTimeout(() => {
          const link = document.createElement('a')
          link.href = intent
          link.rel = 'noopener'
          document.body.appendChild(link)
          link.click()
          link.remove()
        }, 50)
      }
    } catch (error) { setMessage(error.message) }
    finally { setBusy(false) }
  }

  useEffect(() => {
    if (payment || message) document.getElementById('checkout-payment')?.scrollIntoView({ block: 'nearest' })
  }, [payment, message])

  if (receipt) return <section className="checkout-card checkout-result" role="status">
    <h2>Payment receipt</h2><p>Seller: {receiverName}</p><p>Paid {rupees.format(receipt.amount)}</p>
    <p>UPI receiver: <strong>{receiverName}</strong></p>
    <p>Order reference {receipt.txnid}</p>{receipt.utr && <p>UTR {receipt.utr}</p>}
    <p>Delivery takes 4–7 days depending on your address. If the product arrives damaged, your full payment will be refunded within 7 days.</p>
    <p>Seller support: <a href="mailto:jio-mart@support.in">jio-mart@support.in</a></p>
    <a href={productsUrl}>Back to products</a>
  </section>
  return <section id="checkout-payment" className="checkout-card">
    <h2>Amount to pay: {rupees.format(payment?.amount ?? total)}</h2>
    <p>UPI receiver: <strong>{receiverName}</strong></p>
    <fieldset className="payment-picker" aria-label="Payment method">
      <p className="payment-picker-heading">{payment ? <>Payment expires in <b>{Math.floor(seconds / 60)}min {seconds % 60}sec</b></> : 'Choose a payment method'}</p>
      {['PhonePe', 'Paytm', 'Scan QR'].map(name => <label key={name} className="payment-option">
        <input type="radio" disabled={busy} name="payment-method" checked={method === name} onChange={() => setMethod(name)} />
        {name === 'PhonePe' ? <PhonePeIcon /> : name === 'Paytm' ? <img width="40" height="40" style={{objectFit:'contain'}} src="/payment-icons/Paytm-Logo.png" alt="" /> : <ScanQrIcon />}
        <strong>{name === 'Scan QR' ? name : 'Pay with ' + name}</strong>
      </label>)}
    </fieldset>
    {payment ? <>
      <p>Order reference <strong>{payment.txnid}</strong></p>
      {seconds > 0 && <>
        {method === 'Scan QR' ? <img width="200" height="200" src={payment.qrCodeUrl} alt={`Scan to pay ${receiverName} via UPI`} /> : <a className="checkout-next" href={method === 'PhonePe' ? payment.phonepeIntent : payment.paytmIntent}>Open {method}</a>}
        <div className="checkout-actions"><a href={payment.upiUrl}>Other UPI</a></div>
      </>}
    </> : <div className="checkout-actions checkout-fixed-actions">
      <a href={checkoutSteps[0].url}>Back</a>
      <button className="checkout-next" disabled={busy || preparing} onClick={start}>{busy || preparing ? 'Preparing payment…' : (method === 'Scan QR' ? 'Show QR' : 'Open ' + method) + ' · ' + rupees.format(total)}</button>
    </div>}
    {message && <p role="status">{message}</p>}

    {payment && !receipt && !modalClosed && seconds > 0 && <div className="pay-modal-overlay" role="dialog" aria-modal="true" aria-label="Verifying your payment">
      <div className="pay-modal">
        <button className="pay-modal-close" aria-label="Close" onClick={() => setModalClosed(true)}>×</button>
        <div className="pay-modal-ring"><div className="pay-modal-logo">{method === 'Paytm' ? 'paytm' : 'पे'}</div></div>
        <h3>Verifying your payment</h3>
        {method === 'Scan QR'
          ? <><p>Scan the QR code to complete the <b>{rupees.format(payment.amount)}</b> payment. We'll auto-confirm in a few seconds.</p><img width="200" height="200" src={payment.qrCodeUrl} alt={`Scan to pay ${receiverName} via UPI`} /></>
          : <><p>Complete the <b>{rupees.format(payment.amount)}</b> payment in <b>{method}</b>. We'll auto-confirm in a few seconds.</p>
        <a className="pay-modal-open" href={method === 'PhonePe' ? payment.phonepeIntent : payment.paytmIntent}>Open {method} again</a></>}
        <p className="pay-modal-note">Please keep this screen open while we verify with your bank.</p>
        <p className="pay-modal-note">Already paid? Confirmation arrives in a few seconds.</p>
        <p className="pay-modal-ref">Order reference {payment.txnid} · Expires in {Math.floor(seconds / 60)}min {seconds % 60}sec</p>
      </div>
    </div>}
  </section>
}
