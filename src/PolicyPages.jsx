import { homeUrl, infoUrls } from './routes'

const sellerEmail = 'jio-mart@support.in'
const sellerContact = <a href={'mailto:' + sellerEmail}>{sellerEmail}</a>

export const policyPages = {
  'Contact Us': {
    intro: 'Contact the seller, Rahul Jitubhai, about products, delivery or refunds.',
    sections: [['Seller support email', sellerContact]],
  },
  FAQs: {
    intro: 'Answers to common questions about this storefront demo.',
    sections: [
      ['Can I place an order?', 'You can browse products, choose quantities and try the cart and checkout preview. The demo does not create an order or charge you.'],
      ['Can I pay by UPI, card or cash on delivery?', 'Payment is unavailable in the demo. It does not ask for UPI, card or bank details, or collect cash.'],
      ['Does selecting a city schedule delivery?', 'The city selector shows how the location feature works. It does not check service availability or schedule a delivery.'],
      ['What does my browser save?', 'The demo keeps your cart, selected city and delivery form details in this tab’s session storage. Use test details.'],
      ['How can I contact the seller?', sellerContact],
    ],
  },
  'Privacy Policy': {
    intro: 'This notice explains how data is handled on this storefront demo.',
    sections: [
      ['Cart, location and checkout', 'Your browser uses session storage to keep product IDs, quantities, your selected city, the name, mobile number and delivery details you enter, and progress through simulated checkout. Use test details and close the tab or clear this site’s browser data to remove the draft.'],
      ['Accounts and checkout', 'Delivery form details stay in the browser and are never submitted with a real order. The demo does not ask for an account password, OTP or payment credentials.'],
      ['Purchase measurement', 'For verified purchases, the seller shares the order reference, payment time, amount, currency and a hashed mobile number with Meta to measure purchases.'],
      ['Website hosting', <>Vercel hosts the site and may process traffic information such as your IP address and technical details when serving pages. See the <a href="https://vercel.com/legal/privacy-notice">Vercel Privacy Notice</a> for information about its practices.</>],
      ['Product images', 'Some images load from Amazon’s image CDN and Fanzart. When your browser requests those files, the image hosts may receive connection information such as your IP address. The image requests do not send your cart or selected city.'],
    ],
  },
  'Pricing, Delivery, Return and Refund Policy': {
    intro: 'Seller: Rahul Jitubhai. Delivery and refund terms for purchases.',
    sections: [
      ['Pricing', 'Prices are shown in Indian rupees. Live payment collection is currently unavailable.'],
      ['Delivery', 'Delivery takes 4–7 days, depending on your delivery address.'],
      ['Damaged products', <>If your product arrives damaged, your full payment will be refunded within 7 days. Contact the seller at {sellerContact}.</>],
    ],
  },
  'Terms and Conditions': {
    intro: 'These terms describe use of this storefront demo.',
    sections: [
      ['Using the demo', 'You can browse the catalog, open product pages, select a sample city and try the cart and checkout preview. Use the site lawfully and respect other visitors and the availability of the service.'],
      ['Simulated orders and payments', 'Adding an item to the cart or opening checkout does not submit an order, reserve stock or authorize a charge. Only the seller you purchase from can confirm a real order.'],
      ['Catalog information', 'The seller lists all catalog products as available at their displayed prices. Online payment collection is currently unavailable.'],
      ['Data handling', 'See the Privacy Policy for how the demo stores your selections in your browser and how the site is hosted.'],
    ],
  },
  Disclaimer: {
    intro: 'This website is a demonstration of an online storefront.',
    sections: [
      ['Product displays and offers', 'The seller lists all catalog products as available. Check the product page for its price and the order summary for the total.'],
      ['Transactions and support', 'This site does not accept orders, take payments, ship products or offer customer support for purchases made elsewhere. For a real purchase, use the retailer’s official channel.'],
    ],
  },
}

export function PolicyPage({ title, policy }) {
  const isFaq = title === 'FAQs'

  return (
    <div className="policy-page">
      <nav className="cart-breadcrumb" aria-label="Breadcrumb">
        <a href={homeUrl}>Home</a>
        <span aria-hidden="true">›</span>
        <strong>{title}</strong>
      </nav>
      <article className="policy-article">
        <h1>{title}</h1>
        <p>{policy.intro}</p>
        {policy.sections.map(([heading, text]) => isFaq ? (
          <details className="policy-faq" key={heading}>
            <summary>{heading}</summary>
            <p>{text}</p>
          </details>
        ) : (
          <section className="policy-section" key={heading}>
            <h2>{heading}</h2>
            <p>{text}</p>
          </section>
        ))}
      </article>
      <nav className="policy-links" aria-label="Other policies">
        {Object.keys(policyPages).filter((label) => label !== title).map((label) => (
          <a key={label} href={infoUrls[label]}>{label}</a>
        ))}
      </nav>
    </div>
  )
}
