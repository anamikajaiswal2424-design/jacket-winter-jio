import { useEffect, useId, useRef, useState } from 'react'
import { Apple, Bell, MapPin, Play, ShoppingCart, User, X } from 'lucide-react'
import catalog from './reference/catalog.json'
import bannerImage from './bannerImage'
import CatalogImage from './CatalogImage'
import DemoCheckout from './DemoCheckout'
import { CartPage, ProductPage, UnavailablePage } from './StorePages'
import { PolicyPage, policyPages } from './PolicyPages'
import { readSession, saveDemoCheckout, writeSession } from './demoSession'
import { cartUrl, checkoutSteps, filterUrl, homeUrl, infoUrls, productDiscount, productPath, productUrl, productsUrl, rupees } from './routes'

const { products, footerLinks } = catalog
const categories = [...new Set(products.map(({ category }) => category))]
const banners = [
  { title: 'Winter Jackets', subtitle: 'Starting at just ₹249', badge: 'FREE DELIVERY', category: 'Jackets', image: bannerImage },
]
const sampleLocations = ['Mumbai', 'Delhi', 'Bengaluru', 'Kolkata']
const cartStorageKey = 'storefront-demo-cart'
const cartSizesStorageKey = 'storefront-demo-cart-sizes'
const locationStorageKey = 'storefront-demo-location'

function readCart() {
  try {
    const saved = JSON.parse(readSession(cartStorageKey))
    return Object.fromEntries(products.flatMap(({ id }) => {
      const count = saved?.[id]
      return Number.isInteger(count) && count > 0 ? [[id, Math.min(100, count)]] : []
    }))
  } catch {
    return {}
  }
}

function readCartSizes() {
  try {
    const saved = JSON.parse(readSession(cartSizesStorageKey))
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  } catch { return {} }
}

function defaultSize(product) {
  const sizes = String(product?.specs?.Sizes ?? '').split(',').map((size) => size.trim()).filter(Boolean)
  return sizes.includes('M') ? 'M' : sizes[0]
}

function Header({ cartCount, location, onOpen }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  function openPanel(kind) {
    setMenuOpen(false)
    onOpen({ kind })
  }

  return (
    <div className={`fixed-header-wrapper ${scrolled ? 'is-scrolled' : ''}`}>
      <header className="site-header">
        <div className="header-main">
          <button
            className="mobile-menu-button"
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span /><span /><span />
          </button>
          <a href={homeUrl} className="logo" aria-label="JioMart home">
            <img src="/catalog/logo.svg" className="logo-icon" alt="" />
            <span className="logo-text">JioMart</span>
          </a>
          
          <div className="header-actions">
            <button className="header-signin" aria-label="Sign in or register" onClick={() => openPanel('account')}><User /></button>
            <button className="header-bell" aria-label="Notifications" onClick={() => openPanel('notifications')}><Bell /></button>
            <a className="cart-link" href={cartUrl} aria-label={`Open cart (${cartCount})`}>
              <span className="cart-icon-wrap"><ShoppingCart /><b className="cart-count">{cartCount}</b></span>
            </a>
          </div>
        </div>
        <div className="mobile-delivery">
          <button className="md-loc" onClick={() => openPanel('location')}><MapPin />{location}</button>
          <span className="md-time">Delivery: <b>4–7 days</b></span>
        </div>
        <nav className={`main-navigation ${menuOpen ? 'is-open' : ''}`} id="main-navigation" aria-label="Main navigation">
          <div className="navigation-inner">
            <a href={productsUrl} className="nav-all-categories" onClick={() => setMenuOpen(false)}>Browse products</a>
            <div className="nav-links">
              {categories.map((label) => <a href={filterUrl(label)} key={label} onClick={() => setMenuOpen(false)}>{label}</a>)}
              <a className="mobile-nav-cart" href={cartUrl}>Cart ({cartCount})</a>
            </div>
          </div>
        </nav>
      </header>
    </div>
  )
}

function Carousel() {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStart = useRef(0)

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setTimeout(() => setActive((active + 1) % banners.length), 4000)
    return () => window.clearTimeout(timer)
  }, [active, paused])

  function finishSwipe(event) {
    const delta = touchStart.current - event.changedTouches[0].clientX
    if (Math.abs(delta) > 40) setActive((active + Math.sign(delta) + banners.length) % banners.length)
  }

  return (
    <section className="app-hero" aria-label="Featured categories">
      <div
        className="banner-slider"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false)
        }}
        onTouchStart={(event) => { touchStart.current = event.touches[0].clientX }}
        onTouchEnd={finishSwipe}
      >
        <div className="banner-slides">
          {banners.map(({ title, subtitle, badge, category, image }, index) => (
            <a key={category} href={filterUrl(category)} className={`banner-slide catalog-slide ${active === index ? 'active' : ''}`} aria-hidden={active !== index} tabIndex={active === index ? 0 : -1}>
              <span className="catalog-slide-copy hero-copy">
                {badge && <em>{badge}</em>}
                <strong>{title}</strong>
                {subtitle && <small>{subtitle}</small>}
                <span className="hero-cta">Shop Now <span aria-hidden="true">→</span></span>
              </span>
              <CatalogImage src={image} alt="" />
            </a>
          ))}
        </div>
        <div className="slider-dots" aria-label="Choose banner">
          {banners.map(({ category }, index) => (
            <button key={category} className={`slider-dot ${active === index ? 'active' : ''}`} aria-label={`Show ${category} banner`} aria-pressed={active === index} onClick={() => setActive(index)} />
          ))}
        </div>
      </div>
    </section>
  )
}

function ProductCard({ product }) {
  const href = productUrl(product.id)
  return (
    <article className="product-card">
      <a className="product-image-wrap" href={href} aria-label={`View ${product.name}`}>
        <CatalogImage className="product-image" src={product.images[0]} alt={product.name} loading="lazy" />
        {product.mrp > product.price && <span className="discount-badge">{productDiscount(product)}% OFF</span>}
      </a>
      <div className="product-card-body">
        <span className="product-label">{product.category}</span>
        <h3 className="product-name"><a href={href}>{product.name}</a></h3>
        <div className="price-area">
          <span className="sale-price">{rupees.format(product.price)}</span>
          <span className="mrp-price">{rupees.format(product.mrp)}</span>
        </div>
        {product.mrp > product.price && <span className="save-price">Save {rupees.format(product.mrp - product.price)}</span>}
        <div className="product-card-bottom">
          <a className="btn-card" href={href}>View</a>
        </div>
      </div>
    </article>
  )
}

function Footer({ onInfo }) {
  return (
    <footer className="site-footer" id="contact">
      <section className="footer-main">
        <div className="footer-container footer-main-grid">
          <div className="footer-app">
            <p className="footer-app-text">Download JioMart Mobile App Now!!</p>
            <div className="store-badges">
              <button className="store-badge" onClick={() => onInfo('Google Play')}>
                <Play aria-hidden="true" fill="#00e676" stroke="#00d2ff" />
                <span className="badge-text"><small>GET IT ON</small><strong>Google Play</strong></span>
              </button>
              <button className="store-badge" onClick={() => onInfo('App Store')}>
                <Apple aria-hidden="true" fill="currentColor" />
                <span className="badge-text"><small>Download on the</small><strong>App Store</strong></span>
              </button>
            </div>
            <div className="payment-icons" aria-label="Illustrated payment methods">
              <span className="pay pay-visa">VISA</span><span className="pay pay-mc"><i /><i /></span>
              <span className="pay pay-amex">AMEX</span><span className="pay pay-rupay">RuPay</span><span className="pay pay-cod">₹</span>
            </div>
          </div>
          {footerLinks.map(({ title, items }) => (
            <div className="footer-links-block" key={title}>
              <h3 className="footer-links-title">{title}</h3>
              <ul className="footer-links">
                {items.map((label) => <li key={label}><a href={infoUrls[label]}>{label}</a></li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <div className="footer-copy">
        <div className="footer-container">Copyright © 2026 Avenue E-Commerce Limited (AEL). All Rights Reserved.</div>
      </div>
    </footer>
  )
}

function Dialog({ title, children, onClose }) {
  const dialog = useRef(null)
  const heading = useId()

  useEffect(() => {
    const element = dialog.current
    const lastFocused = document.activeElement
    element.showModal()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      element.close()
      document.body.style.overflow = previousOverflow
      lastFocused?.focus()
    }
  }, [])

  return (
    <dialog
      className="store-dialog"
      ref={dialog}
      aria-labelledby={heading}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === dialog.current) onClose() }}
    >
      <div className="dialog-content">
        <div className="dialog-heading">
          <h2 id={heading}>{title}</h2>
          <button className="dialog-close" aria-label="Close" autoFocus onClick={onClose}><X /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export default function App() {
  const [panel, setPanel] = useState(null)
  const [location, setLocation] = useState(() => readSession(locationStorageKey) ?? 'Select Location')
  const [cart, setCart] = useState(readCart)
  const [cartSizes, setCartSizes] = useState(readCartSizes)
  const { pathname, search: urlSearch } = window.location
  const parameters = new URLSearchParams(urlSearch)
  const query = parameters.get('search') ?? ''
  const product = pathname === productPath && products.find(({ id }) => id === parameters.get('id'))
  const isCart = pathname === cartUrl
  const checkoutStep = checkoutSteps.find((step) => step.url === pathname)
  const isHome = [homeUrl, '/mart', '/mart/', '/mart/index.php'].includes(pathname)
  const infoTitle = Object.keys(infoUrls).find((label) => {
    const [path, queryString] = infoUrls[label].split('?')
    return pathname === path && (!queryString || parameters.get('selected') === new URLSearchParams(queryString).get('selected'))
  })
  const policy = policyPages[infoTitle]

  const cartItems = products.filter(({ id }) => cart[id] > 0)
  const cartCount = cartItems.reduce((sum, { id }) => sum + cart[id], 0)
  const search = query.trim().toLowerCase()
  const shown = !search || ['grocery', 'jiomart grocery'].includes(search)
    ? products
    : products.filter(({ name, category }) => `${name} ${category}`.toLowerCase().includes(search))
  const similar = product
    ? products.filter(({ category, id }) => category === product.category && id !== product.id).slice(0, 8)
    : []

  useEffect(() => {
    function refreshFromSession(event) {
      if (event.persisted) {
        setCart(readCart())
        setLocation(readSession(locationStorageKey) ?? 'Select Location')
      }
    }
    window.addEventListener('pageshow', refreshFromSession)
    return () => window.removeEventListener('pageshow', refreshFromSession)
  }, [])

  useEffect(() => {
    const title = product?.name ?? checkoutStep?.title ?? (isCart ? 'Your Cart' : infoTitle)
    if (title) document.title = `${title} | JioMart`
  }, [product, isCart, infoTitle, checkoutStep])

  function changeQuantity(id, delta) {
    const next = { ...cart }
    const count = Math.min(100, Math.max(0, (cart[id] ?? 0) + delta))
    if (count === (cart[id] ?? 0)) return false
    if (count) next[id] = count
    else delete next[id]
    if (!writeSession(cartStorageKey, JSON.stringify(next))) return false
    setCart(next)
    return true
  }

  function rememberSize(id, size) {
    if (!size) return
    const next = { ...cartSizes, [id]: size }
    if (writeSession(cartSizesStorageKey, JSON.stringify(next))) setCartSizes(next)
  }

  function addToCart(id, count, size) {
    rememberSize(id, size)
    changeQuantity(id, count)
    window.location.assign(cartUrl)
  }

  function startCheckout(source, quantities, sizes = cartSizes) {
    if (!saveDemoCheckout({ source, quantities, sizes })) {
      setPanel({ kind: 'checkout-error' })
      return
    }
    window.location.assign(checkoutSteps[0].url)
  }

  let title
  let content

  if (panel?.kind === 'checkout-error') {
    title = 'Checkout could not start'
    content = <p>Allow browser session storage and try again.</p>
  } else if (panel?.kind === 'location') {
    title = 'Select Location'
    content = (
      <div className="location-options">
        {sampleLocations.map((city) => (
          <button key={city} onClick={() => { setLocation(city); writeSession(locationStorageKey, city); setPanel(null) }}>{city}</button>
        ))}
      </div>
    )
  } else if (panel?.kind === 'account') {
    title = 'Sign in or register'
    content = <p>Accounts are unavailable in this storefront.</p>
  } else if (panel?.kind === 'notifications') {
    title = 'Notifications'
    content = <p>No notifications.</p>
  } else if (panel) {
    title = panel.title
    content = <p>This page is unavailable in the storefront.</p>
  }

  return (
    <>
      <Header cartCount={cartCount} location={location} onOpen={setPanel} />
      <main>
        {product && <ProductPage key={product.id} product={product} related={similar} onAdd={addToCart} onAddRelated={(id) => { rememberSize(id, defaultSize(products.find((item) => item.id === id))); return changeQuantity(id, 1) }} onBuy={(id, quantity, size) => startCheckout('product', { [id]: quantity }, { [id]: size })} />}
        {isCart && <CartPage items={cartItems} cart={cart} sizes={cartSizes} count={cartCount} onQuantity={changeQuantity} onCheckout={() => startCheckout('cart', cart)} />}
        {checkoutStep && <DemoCheckout step={checkoutStep} products={products} />}
        {policy && <PolicyPage title={infoTitle} policy={policy} />}
        {!isHome && !product && !isCart && !policy && !checkoutStep && (
          <UnavailablePage title={infoTitle ?? (pathname === productPath ? 'Product not found' : 'Page unavailable')}>
            {infoTitle ? 'This page is unavailable on the reference storefront.' : 'Browse the catalog to find a product.'}
          </UnavailablePage>
        )}
        {isHome && <>
        <Carousel />
        <section className="app-strip" aria-label="Shopping benefits">
          <div className="app-strip-inner">
            <div className="app-chip"><span>🚚</span> Free delivery</div>
            <div className="app-chip"><span>⚡</span> Fast support</div>
            <div className="app-chip"><span>🔒</span> Secure checkout</div>
            <div className="app-chip"><span>↩️</span> Easy returns</div>
          </div>
        </section>
        <section className="products-section" id="products">
          <div className="section-heading-row">
            <h2 className="section-title">Featured Products</h2>
            <p className="section-subtitle">All catalog products are available at the prices shown.</p>
          </div>
          {query && <a href={productsUrl} className="clear-filter">Clear {query} filter</a>}
          <div className="product-grid">
            {shown.map((item) => <ProductCard key={item.id} product={item} />)}
            {!shown.length && <p className="empty-state">No products found.</p>}
          </div>
        </section>
        </>}
      </main>
      <Footer onInfo={(title) => setPanel({ kind: 'info', title })} />
      {panel && <Dialog title={title} onClose={() => setPanel(null)}>{content}</Dialog>}
    </>
  )
}
