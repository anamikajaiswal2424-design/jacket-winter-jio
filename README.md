# JioMart storefront demo

The storefront uses a mobile-width layout with a Kitchenora catalog, category carousel, 50 product pages with descriptions and galleries, a cart, and demo checkout with separate address, summary and payment pages.

## Run locally

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```

The project is ready for Vercel's default Vite deployment settings.

The demo processes cart and checkout interactions in the browser. Delivery form details stay in tab session storage. Use test details when trying the form. The demo does not place orders or charge customers.
