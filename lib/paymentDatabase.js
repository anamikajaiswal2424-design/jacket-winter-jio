import { mongoDb } from './mongo.js';
import { paymentVerificationQuery } from './paymentVerification.js';

const checkoutWindowMs = 24 * 60 * 60 * 1_000;
const paymentTimeFields = [
  'paymentTime',
  'paidAt',
  'transactionDate',
  'txnDate',
  'completedAt',
  'orderCompletedTime',
  'orderCreatedTime',
];

export function providerPaymentTimeMilliseconds(receipt) {
  for (const field of paymentTimeFields) {
    const value = receipt?.[field];
    let milliseconds;
    if (value instanceof Date) {
      milliseconds = value.getTime();
    } else if (typeof value === 'number' || (typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value.trim()))) {
      const timestamp = Number(value);
      milliseconds = timestamp < 10_000_000_000 ? timestamp * 1_000 : timestamp;
    } else if (typeof value === 'string') {
      milliseconds = Date.parse(value);
    }
    if (Number.isFinite(milliseconds) && milliseconds > 0 && milliseconds <= 8_640_000_000_000_000) {
      return milliseconds;
    }
  }
  return undefined;
}

export async function checkMongoPayment(orderId, expectedAmount, collectionOverride, orderCreatedAt) {
  const { query, claimId } = paymentVerificationQuery({ orderId, expectedAmount });
  const collection = collectionOverride || (await mongoDb()).collection('transactions');
  const candidates = await collection.find(query).limit(2).toArray();
  if (candidates.length !== 1) return { status: 'pending' };

  const paidAt = providerPaymentTimeMilliseconds(candidates[0]);
  const createdAt = new Date(orderCreatedAt).getTime();
  if (!(createdAt > 0 && paidAt >= createdAt && paidAt < createdAt + checkoutWindowMs && paidAt <= Date.now())) {
    return { status: 'pending' };
  }

  const match = await collection.findOneAndUpdate(
    { ...query, _id: candidates[0]._id },
    [{ $set: { verifiedOrderId: claimId, verifiedAt: { $ifNull: ['$verifiedAt', '$$NOW'] } } }],
    { returnDocument: 'after', includeResultMetadata: false },
  );
  if (!match) return { status: 'pending' };
  return {
    status: 'success',
    amount: Number(expectedAmount),
    utr: String(match.utrNo || match.utr || match.bankTxnId || ''),
    transactionId: match._id,
    eventTime: Math.floor(paidAt / 1_000),
  };
}

let indexesReady;

export async function ensurePaymentIndexes(db) {
  if (!indexesReady) {
    indexesReady = Promise.all([
      db.collection('store_orders').createIndex({ txnid: 1 }, { unique: true, name: 'unique_payment_reference' }),
      db.collection('store_orders').createIndex({ 'address.phone': 1, createdAt: 1 }, { name: 'checkout_rate_limit' }),
    ]).catch((error) => {
      indexesReady = undefined;
      throw error;
    });
  }
  return indexesReady;
}

export async function reservePaymentOrderId(dbOverride) {
  const db = dbOverride || await mongoDb();
  const counters = db.collection('payment_comment_counters');
  const receipts = db.collection('transactions');
  for (;;) {
    let counter;
    try {
      counter = await counters.findOneAndUpdate(
        { _id: 'five_digit_payment_comment', sequence: { $lt: 90_000 } },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: 'after', includeResultMetadata: false },
      );
    } catch (error) {
      if (error.code === 11000) {
        const current = await counters.findOne({ _id: 'five_digit_payment_comment' });
        if (current?.sequence >= 90_000) throw new Error('All unique payment references are exhausted.');
        continue;
      }
      throw error;
    }
    if (!Number.isInteger(counter?.sequence) || counter.sequence < 1 || counter.sequence > 90_000) {
      throw new Error('Could not allocate a unique payment reference');
    }
    const code = String(9_999 + counter.sequence);
    const exact = new RegExp(`^${code}$`);
    const [receipt, order] = await Promise.all([
      receipts.findOne({ $or: [{ comment: exact }, { remark: exact }, { verifiedOrderId: code }] }),
      db.collection('store_orders').findOne({ txnid: code }),
    ]);
    if (!receipt && !order) return code;
  }
}
