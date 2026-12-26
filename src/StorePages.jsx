import { useEffect, useState } from 'react'
import { Check, ChevronRight, RotateCcw, ShieldCheck, ShoppingCart, Star, Truck } from 'lucide-react'
import CatalogImage from './CatalogImage'
import { homeUrl, productDiscount, productsUrl, productUrl, rupees } from './routes'

const sampleSets = [
  [
    { name: 'Rahul Sharma', rating: 5, text: 'Really impressed with the quality. It looks exactly like the photo and feels premium. Totally satisfied with this purchase.', sample: true },
    { name: 'Priya G', rating: 4, text: 'Product is exactly as shown in the pictures. Delivery was quick and packaging was super neat.', sample: true },
    { name: 'Amit Kumar', rating: 5, text: 'Size chart dekh kar order kiya tha, fitting bilkul sahi aayi. Jacket warm hai aur look bhi premium hai.', sample: true },
    { name: 'Sneha Patel', rating: 4, text: 'Quality price ke hisaab se bahut achhi hai. Colour photo jaisa hi hai, delivery time par ho gayi.', sample: true },
    { name: 'Vikram Singh', rating: 5, text: 'Second time order kar raha hoon. Stitching aur zip quality dono solid hain, value for money.', sample: true },
  ],
  [
    { name: 'Neha Verma', rating: 4, text: 'Sweater ke upar bhi fit comfortable hai. Sleeves thodi lambi hain.', sample: true },
    { name: 'Arjun Rao', rating: 5, text: 'The pockets are deep enough for my phone and gloves. Handy for morning walks.', sample: true },
    { name: 'Meera Shah', rating: 4, text: 'Jacket halki hai aur fold karke bag mein aasani se aa jaati hai.', sample: true },
    { name: 'Kabir Joshi', rating: 5, text: 'The lining feels soft and the zip runs smoothly all the way up.', sample: true },
    { name: 'Isha Gupta', rating: 5, text: 'Size guide se medium liya. Shoulders par fit ekdum sahi hai.', sample: true },
  ],
]

function nextSampleSet() {
  try {
    const key = 'dailybasket.sampleReviewSet'
    const previous = Number(window.sessionStorage.getItem(key) ?? -1)
    const next = sampleSets[previous] ? (previous + 1) % sampleSets.length : 0
    window.sessionStorage.setItem(key, String(next))
    return sampleSets[next]
  } catch {
    return sampleSets[Math.floor(Math.random() * sampleSets.length)]
  }
}

// Select once per page load so React re-renders keep the same reviews.
const sampleReviews = nextSampleSet()

function RelatedCartButton({ item, onAdd }) {
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    if (!feedback) return
    const timeout = window.setTimeout(() => setFeedback(null), 1100)
    return () => window.clearTimeout(timeout)
  }, [feedback])

  function addItem() {
    if (!feedback) setFeedback(onAdd(item.id) ? 'added' : 'failed')
  }

  return (
    <>
      <button
        type="button"
        className="pd-card-button pd-card-add"
        data-feedback={feedback ?? undefined}
        aria-label={`Add to cart: ${item.name}`}
        aria-disabled={Boolean(feedback)}
        onClick={addItem}
      >
        {feedback === 'added' ? <><Check aria-hidden="true" /> Added</> : feedback === 'failed' ? 'Could not add' : 'Add to cart'}
      </button>
      <span className="pd-cart-feedback" role="status">
        {feedback === 'added' && `Added ${item.name} to the cart.`}
        {feedback === 'failed' && 'Could not add this item. Check the cart quantity or browser storage.'}
      </span>
    </>
  )
}

const sizeChart = [['XS','34'],['S','36'],['M','38'],['L','40'],['XL','42'],['2XL','44'],['XXL','44'],['3XL','46'],['4XL','48'],['5XL','50'],['6XL','52'],['7XL','54']]

export function ProductPage({ product, related, onAdd, onAddRelated, onBuy }) {
  const sizes = String(product.specs?.Sizes ?? '').split(',').map((size) => size.trim()).filter(Boolean)
  const [size, setSize] = useState(() => sizes.includes('M') ? 'M' : sizes[0])
  const [quantity, setQuantity] = useState(1)
  const [selectedImage, setSelectedImage] = useState(0)
  const price = rupees.format(product.price)
  const mrp = rupees.format(product.mrp)
  const specs = [
    ['Category', product.category],
    ...Object.entries(product.specs ?? {}),
  ]

  return (
    <div className="pd-page">
      <div className="pd-container">
        <nav className="pd-breadcrumb" aria-label="Breadcrumb">
          <a href={homeUrl}>Home</a><span aria-hidden="true">›</span>
          <a href={productsUrl}>Products</a><span aria-hidden="true">›</span>
          <strong>{product.name}</strong>
        </nav>
        <section className="pd-main" aria-label="Product details">
          <div className="pd-gallery">
            <div className="pd-image-box">
              <CatalogImage src={product.images[selectedImage]} alt={product.name} fetchPriority="high" />
            </div>
            {product.images.length > 1 && (
              <div className="catalog-gallery" aria-label="Product photos">
                {product.images.map((image, index) => (
                  <button
                    type="button"
                    key={image}
                    aria-label={`Show photo ${index + 1}`}
                    aria-pressed={selectedImage === index}
                    onClick={() => setSelectedImage(index)}
                  >
                    <CatalogImage src={image} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="pd-info">
            <div className="pd-chips">
              <span className="pd-chip pd-chip-grey">{product.category}</span>
            </div>
            <h1 className="pd-title">{product.name}</h1>
            <div className="pd-price-card">
              <div className="pd-price-row">
                <span className="pd-sale">{price}</span>
                <span className="pd-mrp">MRP <del>{mrp}</del></span>
              </div>
              {product.mrp > product.price && <span className="pd-save">{rupees.format(product.mrp - product.price)} OFF</span>}
             
            </div>
            {sizes.length > 0 && (
              <div className="pd-size-block">
                <div className="pd-size-head"><strong>Select Size</strong>{size && <span>Size: {size}</span>}</div>
                <div className="pd-size-options" role="radiogroup" aria-label="Select size">
                  {sizes.map((option) => (
                    <button type="button" key={option} role="radio" aria-checked={size === option}
                      className={size === option ? 'pd-size-option pd-size-selected' : 'pd-size-option'}
                      onClick={() => setSize(option)}>{option}</button>
                  ))}
                </div>
                <details className="pd-size-chart">
                  <summary>Size Chart</summary>
                  <table>
                    <thead><tr><th>Size</th><th>Chest (inches)</th></tr></thead>
                    <tbody>
                      {sizeChart.filter(([label]) => sizes.includes(label)).map(([label, chest]) => (
                        <tr key={label}><td>{label}</td><td>{chest}</td></tr>
                      ))}
                    </tbody>
                  </table>
                  <p>For a loose fit, choose one size bigger.</p>
                </details>
              </div>
            )}
            <ul className="pd-trust">
              <li><span className="pd-trust-icon"><Truck aria-hidden="true" /></span><strong>Free Delivery</strong><small>Delivery in 4–7 days</small></li>
              <li><span className="pd-trust-icon"><ShieldCheck aria-hidden="true" /></span><strong>Secure UPI Payment</strong><small>PhonePe / Paytm / QR</small></li>
              <li><span className="pd-trust-icon"><RotateCcw aria-hidden="true" /></span><strong>Easy Returns</strong><small>Full refund if damaged</small></li>
            </ul>
            <form className="pd-buy" onSubmit={(event) => { event.preventDefault(); onAdd(product.id, quantity, size) }}>
              <div className="pd-buy-price" aria-live="polite"><strong>{rupees.format(product.price * quantity)}</strong><del>{rupees.format(product.mrp * quantity)}</del></div>
              <div className="pd-qty">
                <label htmlFor="product-quantity">Qty</label>
                <div className="pd-qty-control">
                  <button type="button" aria-label="Decrease quantity" disabled={quantity === 1} onClick={() => setQuantity(quantity - 1)}>−</button>
                  <input id="product-quantity" type="number" value={quantity} min="1" max="100" readOnly />
                  <button type="button" aria-label="Increase quantity" disabled={quantity === 100} onClick={() => setQuantity(quantity + 1)}>+</button>
                </div>
              </div>
              <div className="pd-buy-actions">
                <button className="pd-add pd-add-secondary" type="submit">Add to Cart</button>
                <button className="pd-add" type="button" onClick={() => onBuy(product.id, quantity, size)}>Buy now</button>
              </div>
            </form>
            <details className="pd-section" open>
              <summary>About this product</summary>
              <ul className="pd-bullets">{product.description.map((text) => <li key={text}>{text}</li>)}</ul>
            </details>
            <details className="pd-section">
              <summary>Product information</summary>
              <dl className="pd-specs">
                {specs.map(([label, value]) => (
                  <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                ))}
              </dl>
            </details>
          </div>
        </section>
        <section className="pd-reviews" aria-label="Ratings and reviews">
          {(() => {
            const realReviews = Array.isArray(product.reviews) ? product.reviews : []
            const isSample = realReviews.length === 0
            const reviews = isSample ? sampleReviews : realReviews
            const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0
            const labels = [[5,'Very Good'],[4,'Good'],[3,'Ok-Ok'],[2,'Bad'],[1,'Very Bad']]
            return (
              <>
                <h2>Ratings &amp; Reviews</h2>
                {isSample && <small style={{ display: 'block', marginBottom: 12 }}>These ratings and reviews are fictional.</small>}
                <div className="pd-rating-top">
                  <div className="pd-rating-score">
                    <span className="pd-rating-badge">{reviews.length ? average.toFixed(1) : '0.0'} <Star aria-hidden="true" /></span>
                    <strong>{reviews.length} rating{reviews.length === 1 ? '' : 's'}</strong>
                    <small>{reviews.length} review{reviews.length === 1 ? '' : 's'}</small>
                  </div>
                  <div className="pd-rating-bars">
                    {labels.map(([rating, label]) => {
                      const count = reviews.filter((review) => review.rating === rating).length
                      const width = reviews.length ? Math.round(count / reviews.length * 100) : 0
                      return (
                        <div className="pd-rating-row" key={rating}>
                          <span>{label}</span>
                          <span className="pd-rating-track"><span className={`pd-rating-fill pd-rating-fill-${rating}`} style={{ width: `${width}%` }} /></span>
                          <span>{count}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
                {reviews.length > 0 ? (
                  <ul className="pd-review-list">
                    {reviews.map((review, index) => (
                      <li key={index}>
                        <div className="pd-review-head">
                          <span className="pd-review-avatar">{String(review.name ?? 'C').trim().split(/\s+/).map((part) => part.charAt(0)).slice(0,2).join('').toUpperCase()}</span>
                          <div>
                            <strong>{review.name}</strong>
                            {!review.sample && review.verified && <small className="pd-verified">✓ Verified Purchase</small>}
                          </div>
                          {review.date && <small className="pd-review-date">{review.date}</small>}
                        </div>
                        <p className="pd-review-stars">
                          <span className="pd-stars" aria-label={`${review.rating} out of 5 stars`}>{[1,2,3,4,5].map((star) => <Star key={star} className={star <= review.rating ? 'pd-star-filled' : ''} />)}</span>
                          <strong>{labels.find(([rating]) => rating === review.rating)?.[1]}</strong>
                        </p>
                        <p>{review.text}</p>
                        {product.images.length > 0 && (
                          <figure style={{ margin: '10px 0 0', width: 88 }}>
                            <CatalogImage
                              src={product.images[index % product.images.length]}
                              alt={product.name}
                              loading="lazy"
                              width={88}
                              height={104}
                              style={{ display: 'block', objectFit: 'contain', borderRadius: 8, border: '1px solid #e4e9f0' }}
                            />
                            <figcaption style={{ fontSize: 12, marginTop: 4 }}>Product photo</figcaption>
                          </figure>
                        )}
                        {review.size && <small className="pd-review-size">Size purchased: {review.size}</small>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="pd-reviews-empty">
                    <p>No reviews yet for this product.</p>
                    <small>Bought this jacket? Share your review with us on WhatsApp and we will add it here.</small>
                  </div>
                )}
              </>
            )
          })()}
        </section>
        <section className="pd-related">
          <div className="pd-related-head">
            <h2>Similar Products</h2>
            <a href={productsUrl}>View All <ChevronRight aria-hidden="true" /></a>
          </div>
          <div className="pd-related-track">
            {related.map((item) => (
              <article className="pd-card" key={item.id}>
                <a className="pd-card-image" href={productUrl(item.id)}>
                  <CatalogImage src={item.images[0]} alt={item.name} loading="lazy" />
                  {item.mrp > item.price && <span className="pd-card-flag">{productDiscount(item)}% OFF</span>}
                </a>
                <div className="pd-card-body">
                  <h3 className="pd-card-name"><a href={productUrl(item.id)}>{item.name}</a></h3>
                  <div className="pd-card-price"><strong>{rupees.format(item.price)}</strong><del>{rupees.format(item.mrp)}</del></div>
                  <RelatedCartButton item={item} onAdd={onAddRelated} />
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

export function CartPage({ items, cart, sizes = {}, count, onQuantity, onCheckout }) {
  const total = items.reduce((sum, { id, price }) => sum + price * cart[id], 0)

  return (
    <div className="modern-cart-page">
      <div className="container">
        <nav className="cart-breadcrumb" aria-label="Breadcrumb">
          <a href={homeUrl}>Home</a><span aria-hidden="true">›</span><strong>Shopping Cart</strong>
        </nav>
        <div className="cart-page-heading"><h1>Your Cart</h1></div>
        {items.length === 0 ? (
          <section className="modern-empty-cart">
            <div className="empty-cart-icon"><ShoppingCart aria-hidden="true" /></div>
            <h2>Your cart is empty</h2>
            <p>You have not added any products yet. Explore products and find something you like.</p>
            <a href={productsUrl} className="btn btn-primary btn-large">Start Shopping</a>
          </section>
        ) : (
          <div className="modern-cart-layout">
            <section aria-label="Cart products">
              <div className="cart-products-header"><h2>Products <span>{count}</span></h2></div>
              <div className="modern-cart-items">
                {items.map((product) => (
                  <article className="modern-cart-item" key={product.id}>
                    <a className="cart-product-image" href={productUrl(product.id)}>
                      <CatalogImage src={product.images[0]} alt={product.name} loading="lazy" />
                      {product.mrp > product.price && <b>{productDiscount(product)}% OFF</b>}
                    </a>
                    <div className="modern-cart-item-info">
                      <h3><a href={productUrl(product.id)}>{product.name}</a></h3>
                      <div className="cart-item-prices"><strong>{rupees.format(product.price)}</strong> <del>{rupees.format(product.mrp)}</del></div>
                      {sizes[product.id] && <div className="cart-item-size">Size: {sizes[product.id]}</div>}
                      <button className="modern-remove-link" onClick={() => onQuantity(product.id, -cart[product.id])}>Remove</button>
                    </div>
                    <div className="modern-cart-item-right">
                      <span className="cart-quantity-label">Qty</span>
                      <div className="quantity-buttons">
                        <button aria-label={`Decrease quantity of ${product.name}`} onClick={() => onQuantity(product.id, -1)}>−</button>
                        <span>{cart[product.id]}</span>
                        <button aria-label={`Increase quantity of ${product.name}`} disabled={cart[product.id] >= 100} onClick={() => onQuantity(product.id, 1)}>+</button>
                      </div>
                      <strong className="cart-item-total">{rupees.format(product.price * cart[product.id])}</strong>
                    </div>
                  </article>
                ))}
              </div>
              <a className="continue-shopping-link" href={productsUrl}>Continue Shopping</a>
            </section>
            <section className="modern-summary-card" aria-label="Order summary">
              <div className="summary-heading"><h2>Order Summary</h2></div>
              <div className="summary-line"><span>Subtotal</span><strong>{rupees.format(total)}</strong></div>
              <div className="summary-line"><span>Delivery charge</span><strong className="free-text">Free</strong></div>
              <div className="summary-divider" />
              <div className="summary-total-line"><span>Total</span><strong>{rupees.format(total)}</strong></div>
            </section>
            <div className="mobile-checkout-bar">
              <div className="mobile-checkout-total"><span>Total</span><strong>{rupees.format(total)}</strong></div>
              <button className="mobile-checkout-button" onClick={onCheckout}>Proceed to Checkout</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function UnavailablePage({ title, children }) {
  return (
    <div className="modern-cart-page">
      <div className="container">
        <nav className="cart-breadcrumb" aria-label="Breadcrumb">
          <a href={homeUrl}>Home</a><span aria-hidden="true">›</span><strong>{title}</strong>
        </nav>
        <div className="cart-page-heading"><h1>{title}</h1></div>
        <section className="modern-empty-cart">
          <p>{children}</p>
          <a href={productsUrl} className="btn-primary">Browse products</a>
        </section>
      </div>
    </div>
  )
}
