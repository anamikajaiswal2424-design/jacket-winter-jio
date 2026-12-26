import { createRequire } from 'node:module';
const { products: catalog } = createRequire(import.meta.url)('../src/reference/catalog.json');

const products = new Map(catalog.map((product) => [product.id, product]));

export function pricedCart(requested) {
  if (!Array.isArray(requested) || requested.length < 1 || requested.length > 50) {
    throw new Error('Choose items before payment');
  }
  const seen = new Set();
  const lines = [];
  let subtotalCents = 0;
  for (const item of requested) {
    const productId = String(item?.productId || item?.id || '').trim();
    const quantity = Number(item?.quantity ?? item?.qty);
    if (!productId || seen.has(productId)) throw new Error('Invalid cart item');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) throw new Error('Invalid quantity');
    const product = products.get(productId);
    if (!product) throw new Error('A cart product is unavailable');
    if (!Number.isInteger(product.price) || product.price <= 0) throw new Error('Invalid product price');
    const size = typeof item?.size === 'string' ? item.size.trim() : '';
    const allowedSizes = String(product.specs?.Sizes ?? '').split(',').map((value) => value.trim()).filter(Boolean);
    if (size && allowedSizes.length && !allowedSizes.includes(size)) throw new Error('Invalid size selected');
    seen.add(productId);
    const lineCents = product.price * quantity * 100;
    subtotalCents += lineCents;
    if (!Number.isSafeInteger(subtotalCents) || subtotalCents > 100_000_000) {
      throw new Error('Cart exceeds allowed amount');
    }
    lines.push({
      productId,
      title: product.name,
      size: size || null,
      quantity,
      unitPrice: product.price,
      lineAmount: lineCents / 100,
    });
  }
  return { lines, subtotal: subtotalCents / 100, amount: subtotalCents / 100 };
}

export function validateAddress(value = {}) {
  const fields = ['name', 'phone', 'line1', 'area', 'pin', 'city', 'state'];
  const address = {};
  for (const field of fields) {
    if (typeof value[field] !== 'string') throw new Error('Delivery address is incomplete');
    address[field] = value[field].trim().slice(0, 200);
    if (!address[field]) throw new Error('Delivery address is incomplete');
  }
  if (!/^\d{10}$/.test(address.phone) || !/^\d{6}$/.test(address.pin)) {
    throw new Error('Invalid phone number or PIN code');
  }
  return address;
}
