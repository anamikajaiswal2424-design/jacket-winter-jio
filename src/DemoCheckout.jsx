import { useEffect, useState } from 'react'
import CatalogImage from './CatalogImage'
import Payment from './DemoPayment'
import { readDemoCheckout, saveDemoCheckout } from './demoSession'
import { cartUrl, checkoutSteps, productsUrl, productUrl, rupees } from './routes'

const [addressStep, summaryStep, paymentStep] = checkoutSteps
const sellerName = 'Rahul Jitubhai'

const addressFields = [
  { name: 'name', label: 'Full name', autoComplete: 'shipping name', maxLength: 100 },
  { name: 'phone', label: 'Mobile number', type: 'tel', inputMode: 'numeric', autoComplete: 'shipping tel-national', pattern: '[6-9][0-9]{9}', maxLength: 10, hint: '10 digits' },
  { name: 'line1', label: 'House, building and street', autoComplete: 'shipping address-line1', maxLength: 200, fullWidth: true },
  { name: 'area', label: 'Area or locality', autoComplete: 'shipping address-line2', maxLength: 100 },
  { name: 'city', label: 'City or town', autoComplete: 'shipping address-level2', maxLength: 100 },
  { name: 'state', label: 'State / UT', autoComplete: 'shipping address-level1', maxLength: 100 },
  { name: 'pin', label: 'PIN code', inputMode: 'numeric', autoComplete: 'shipping postal-code', pattern: '[1-9][0-9]{5}', maxLength: 6, hint: '6 digits' },
]

function readDeliveryAddress(input) {
  const address = {}
  for (const { name, maxLength, pattern } of addressFields) {
    const value = typeof input?.[name] === 'string' ? input[name].trim() : ''
    if (!value || value.length > maxLength || (pattern && !new RegExp(`^${pattern}$`).test(value))) {
      return null
    }
    address[name] = value
  }
  return address
}

function CheckoutLayout({ step, children }) {
  const isPayment = step.id === paymentStep.id

  return (
    <div className="checkout-page" data-checkout-step={step.id}>
      <nav className="checkout-progress" aria-label="Checkout steps">
        <ol>
          {checkoutSteps.map((item, index) => (
            <li key={item.id} aria-current={step.id === item.id ? 'step' : undefined}>
              <span aria-hidden="true">{index + 1}</span>{item.label}
            </li>
          ))}
        </ol>
      </nav>
      <h1>{step.title}</h1>
      {isPayment && (
        <dl className="checkout-seller">
          <dt>Seller</dt>
          <dd>{sellerName}</dd>
        </dl>
      )}
      {children}
    </div>
  )
}

function CheckoutNotice({ children, link, label }) {
  return (
    <section className="checkout-card checkout-notice">
      <p>{children}</p>
      <a className="checkout-next" href={link}>{label}</a>
    </section>
  )
}

function AddressCard({ address, onSummary, backUrl }) {
  const [error, setError] = useState('')

  function submitAddress(event) {
    event.preventDefault()
    const form = event.currentTarget
    const deliveryAddress = readDeliveryAddress(Object.fromEntries(new FormData(form)))
    if (!deliveryAddress) {
      setError('Please check that every address field is filled in correctly.')
      return
    }
    setError('')
    onSummary(deliveryAddress)
  }

  return (
    <form onSubmit={submitAddress}>
      <fieldset className="checkout-card checkout-choices checkout-address-card">
        <legend>Enter delivery details</legend>
        <p>DailyBasket uses this address to process your order.</p>
        <div className="checkout-address-fields">
          {addressFields.map(({ name, label, type = 'text', autoComplete, inputMode, pattern, maxLength, hint, fullWidth }) => (
            <label className={fullWidth ? 'checkout-address-field checkout-address-field-wide' : 'checkout-address-field'} key={name}>
              <span>{label}</span>
              <input
                name={name}
                type={type}
                autoComplete={autoComplete}
                inputMode={inputMode}
                pattern={pattern}
                maxLength={maxLength}
                defaultValue={address?.[name] ?? ''}
                placeholder={hint}
                required
              />
            </label>
          ))}
        </div>
        {error && <p className="checkout-note" role="alert">{error}</p>}
      </fieldset>
      <div className="checkout-actions checkout-fixed-actions">
        <a href={backUrl}>Back</a>
        <button type="submit" className="checkout-next">Continue to order summary</button>
      </div>
    </form>
  )
}

function OrderSummary({ items, address, onPayment }) {
  const itemCount = items.reduce((count, item) => count + item.quantity, 0)
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)

  return (
    <>
      <section className="checkout-card">
        <div className="checkout-card-heading">
          <h2>Delivery address</h2>
          <a href={addressStep.url}>Change</a>
        </div>
        <p><strong>{address.name}</strong> · {address.phone}</p>
        <p>{address.line1}, {address.area}<br />{address.city}, {address.state} {address.pin}</p>
      </section>
      <section className="checkout-card">
        <h2>Items ({itemCount})</h2>
        <ul className="checkout-items">
          {items.map((item) => (
            <li key={item.id}>
              <CatalogImage src={item.images[0]} alt="" />
              <div>
                <a href={productUrl(item.id)}>{item.name}</a>
                <small>{rupees.format(item.price)} × {item.quantity}{item.size ? ` · Size: ${item.size}` : ''}</small>
              </div>
              <strong>{rupees.format(item.price * item.quantity)}</strong>
            </li>
          ))}
        </ul>
        <dl className="checkout-totals">
          <div><dt>Subtotal</dt><dd>{rupees.format(subtotal)}</dd></div>
          <div><dt>Delivery</dt><dd>Free</dd></div>
          <div><dt>Total</dt><dd>{rupees.format(subtotal)}</dd></div>
        </dl>
        <p>Delivery takes 4–7 days, depending on your delivery address.</p>
        <p>If your product arrives damaged, your full payment will be refunded within 7 days. Email <a href="mailto:jio-mart@support.in">jio-mart@support.in</a>.</p>
      </section>
      <div className="checkout-actions checkout-fixed-actions">
        <a href={addressStep.url}>Back</a>
        <button type="button" className="checkout-next" onClick={onPayment}>Continue to payment</button>
      </div>
    </>
  )
}

export default function DemoCheckout({ products, step }) {
  const [draft, setDraft] = useState(readDemoCheckout)
  const [storageError, setStorageError] = useState(false)
  const address = readDeliveryAddress(draft?.address)
  const items = products.flatMap((product) => {
    const quantity = draft?.quantities[product.id]
    return Number.isInteger(quantity) && quantity > 0 && quantity <= 100 ? [{ ...product, quantity, size: draft?.sizes?.[product.id] }] : []
  })

  useEffect(() => {
    function refreshDraft(event) {
      if (event.persisted) setDraft(readDemoCheckout())
    }
    window.addEventListener('pageshow', refreshDraft)
    return () => window.removeEventListener('pageshow', refreshDraft)
  }, [])

  function save(next, nextUrl) {
    if (!saveDemoCheckout(next)) {
      setStorageError(true)
      return
    }
    setStorageError(false)
    setDraft(next)
    if (nextUrl) window.location.assign(nextUrl)
  }

  let content
  if (!items.length) {
    content = <CheckoutNotice link={productsUrl} label="Browse products">Choose a product or add items to your cart to start checkout.</CheckoutNotice>
  } else if (step.id === addressStep.id) {
    const backUrl = draft.source === 'product' ? productUrl(items[0].id) : cartUrl
    content = <AddressCard key={JSON.stringify(address)} address={address} backUrl={backUrl} onSummary={(nextAddress) => {
      const { addressId: _legacyAddress, ...checkout } = draft
      save({ ...checkout, address: nextAddress, payment: null, reviewed: false, completedMethod: null, demoReference: null, demoResult: null }, summaryStep.url)
    }} />
  } else if (!address) {
    content = <CheckoutNotice link={addressStep.url} label="Enter delivery address">Enter your delivery details to continue.</CheckoutNotice>
  } else if (step.id === summaryStep.id) {
    content = <OrderSummary items={items} address={address} onPayment={() => {
      save({ ...draft, reviewed: true }, paymentStep.url)
    }} />
  } else if (!draft.reviewed) {
    content = <CheckoutNotice link={summaryStep.url} label="Review order summary">Review your order summary before opening payment.</CheckoutNotice>
  } else {
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    content = <Payment total={total} items={items} address={address} payment={draft.payment}
      onCreated={(payment) => save({ ...draft, payment })} />
  }

  return (
    <CheckoutLayout step={step}>
      {content}
      {storageError && <p role="alert" className="checkout-note">Checkout could not save this step. Allow browser session storage and try again.</p>}
    </CheckoutLayout>
  )
}
