import { sendPurchase } from '../lib/metaPurchase.js';
async function reportVerified(order, db) {
  try { await sendPurchase(order, db.collection('store_orders')); }
  catch { console.error('Purchase reporting will retry', order.txnid); }
}
import { createHash, timingSafeEqual } from 'node:crypto';
import { settleCheckoutPayment } from '../lib/checkoutPayments.js';
import { mongoDb } from '../lib/mongo.js';

export async function validateOrder(db, txnid, paymentToken) {
  if (typeof txnid !== 'string' || !/^\d{5}$/.test(txnid) || typeof paymentToken !== 'string' || !/^[0-9a-f]{64}$/.test(paymentToken)) return null;
  const order = await db.collection('store_orders').findOne({ txnid });
  if (!order?.tokenHash || typeof order.tokenHash !== 'string' || order.tokenHash.length !== 64) return null;
  const supplied = createHash('sha256').update(paymentToken).digest();
  const expected = Buffer.from(order.tokenHash, 'hex');
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  return order;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  if (process.env.VERCEL_ENV === 'preview') {
    return res.status(503).json({ success: false, status: 'pending', error: 'Payment verification is disabled in preview.' });
  }
  if (!process.env.MONGODB_URI?.trim()) {
    return res.status(503).json({ success: false, status: 'pending', error: 'Payment verification is not configured. Do not pay again.' });
  }
  try {
    const db = await mongoDb();
    const order = await validateOrder(db, req.body?.txnid, req.body?.paymentToken);
    if (!order) return res.status(403).json({ success: false, error: 'Payment reference not recognized' });
    if (order.status === 'paid') {
      await reportVerified(order, db);
      return res.status(200).json({ success: true, status: 'success', txnid: order.txnid, amount: order.amount, utr: order.utr || '' });
    }
    if (Date.now() > new Date(order.expiresAt).getTime()) {
      return res.status(200).json({ success: true, status: 'pending', code: 'ORDER_EXPIRED', error: 'Payment reference has expired. Contact support if you already paid.' });
    }
    const result = await settleCheckoutPayment(order, { loadOrders: () => db.collection('store_orders') });
    if (result.status === 'success') {
      await reportVerified(order, db);
      return res.status(200).json({ success: true, status: 'success', txnid: order.txnid, amount: order.amount, utr: result.utr || '' });
    }
    return res.status(200).json({ success: true, status: 'pending' });
  } catch (error) {
    console.error('verify-payment', error.name, error.code || '');
    return res.status(503).json({ success: false, status: 'pending', error: 'Payment verification is temporarily unavailable. Do not pay again.' });
  }
}
