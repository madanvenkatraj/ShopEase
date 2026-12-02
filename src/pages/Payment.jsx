import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import PageLoader from '../components/PageLoader';
import { etaLabel, useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';
import { CheckoutSteps } from './Checkout';
import '../styles/checkout.css';
import '../styles/payment.css';

const methods = [
  { id: 'card', label: 'Credit or debit card', icon: 'card', note: 'Visa, Mastercard, RuPay, Amex' },
  { id: 'upi', label: 'UPI', icon: 'smartphone', note: 'Google Pay, PhonePe, Paytm, BHIM' },
  { id: 'netbanking', label: 'Net banking', icon: 'bank', note: 'All major Indian banks' },
  { id: 'cod', label: 'Cash on delivery', icon: 'cash', note: 'Pay with cash or UPI at your door' },
];
const banks = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank'];

// QA-067: digits only. Amex (34/37) uses 15 digits in 4-6-5 groups, other cards 16 in groups of 4.
const isAmex = (digits) => /^3[47]/.test(digits);
const cardLength = (digits) => (isAmex(digits) ? 15 : 16);
const formatCardNumber = (v) => {
  const digits = v.replace(/\D/g, '');
  const d = digits.slice(0, cardLength(digits));
  if (isAmex(d)) return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(' ');
  return d.replace(/(\d{4})(?=\d)/g, '$1 ');
};

function QrCode() {
  const cells = Array.from({ length: 21 * 21 }, (_, i) => {
    const x = i % 21;
    const y = Math.floor(i / 21);
    const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
    if (finder) {
      const fx = x > 13 ? x - 14 : x;
      const fy = y > 13 ? y - 14 : y;
      return fx === 0 || fy === 0 || fx === 6 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5);
    }
    return (x * 7 + y * 13 + x * y) % 5 < 2;
  });
  return (
    <svg viewBox="0 0 21 21" width="168" height="168" role="img" aria-label="UPI QR code for this payment" shapeRendering="crispEdges">
      <rect width="21" height="21" fill="#fff" />
      {cells.map((on, i) => (on ? <rect key={i} x={i % 21} y={Math.floor(i / 21)} width="1" height="1" fill="#14213d" /> : null))}
    </svg>
  );
}

export default function Payment() {
  const { cartLines, totals, checkout, placeOrder, notify, user, authReady, backend } = useStore();
  const navigate = useNavigate();
  const [method, setMethod] = useState('card');
  const [card, setCard] = useState({ number: '', name: '', expiry: '', cvv: '', save: true });
  const [upi, setUpi] = useState('');
  const [bank, setBank] = useState('');
  const [errors, setErrors] = useState({});
  const [processing, setProcessing] = useState(false);
  const [placed, setPlaced] = useState(null);

  const fee = checkout?.deliveryFee || 0;
  const payable = totals.total + fee;

  if (placed) {
    return (
      <div className="container page">
        <div className="card success">
          <span className="success__icon"><Icon name="check" size={40} stroke={2.6} /></span>
          <h1>Order placed</h1>
          <p>Thanks for shopping with ShopEase. A confirmation has been sent to your email and phone.</p>
          <dl className="success__facts">
            <div><dt>Order ID</dt><dd>{placed.id}</dd></div>
            <div><dt>Amount</dt><dd>{formatPrice(placed.total)}</dd></div>
            <div><dt>Paid with</dt><dd>{placed.payment}</dd></div>
            <div><dt>Arriving by</dt><dd>{etaLabel(placed.eta)}</dd></div>
          </dl>
          <div className="success__actions">
            <Link to="/orders" className="btn btn--primary">View my orders</Link>
            <Link to="/products" className="btn btn--ghost">Continue shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  if (!authReady) return <PageLoader />;

  if (backend === 'supabase' && !user) {
    return <Navigate to="/login" replace state={{ from: '/checkout' }} />;
  }

  if (cartLines.length === 0) {
    return (
      <div className="container page">
        <EmptyState icon="card" title="No payment due" text="Your cart is empty, so there's nothing to pay for right now." actionLabel="Browse products" actionTo="/products" />
      </div>
    );
  }

  // Payment needs a delivery address chosen on the checkout step first.
  if (!checkout?.address) return <Navigate to="/checkout" replace />;

  const validate = () => {
    const e = {};
    if (method === 'card') {
      const num = card.number.replace(/\s/g, '');
      if (!/^\d+$/.test(num) || num.length !== cardLength(num)) e.number = isAmex(num) ? 'Enter the 15-digit Amex card number' : 'Enter the 16-digit card number';
      if (!card.name.trim()) e.name = 'Enter the name printed on the card';
      const m = card.expiry.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
      if (!m) e.expiry = 'Use MM/YY format';
      else {
        const exp = new Date(2000 + Number(m[2]), Number(m[1]), 0, 23, 59);
        if (exp < new Date()) e.expiry = 'This card has expired';
      }
      if (!/^\d{3,4}$/.test(card.cvv)) e.cvv = 'Enter the 3 or 4 digit CVV';
      else if (isAmex(num) ? card.cvv.length !== 4 : card.cvv.length !== 3) e.cvv = isAmex(num) ? 'Amex cards use a 4-digit CVV' : 'Enter the 3-digit CVV';
    }
    if (method === 'upi' && !/^[\w.-]{2,}@[a-z]{2,}$/i.test(upi.trim())) e.upi = 'Enter a UPI ID like name@okhdfcbank';
    if (method === 'netbanking' && !bank) e.bank = 'Choose your bank';
    return e;
  };

  const pay = async (e) => {
    e.preventDefault();
    if (processing) return;
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) {
      notify('Check the highlighted payment details', 'error');
      return;
    }
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 1600));
    const label = { card: 'Card', upi: 'UPI', netbanking: 'Net Banking', cod: 'Cash on Delivery' }[method];
    const res = await placeOrder(label);
    setProcessing(false);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    setPlaced(res.order);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setC = (k) => (e) => {
    setCard((c) => ({ ...c, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };
  const err = (k) => errors[k] && <p className="field__error"><Icon name="alert" size={14} /> {errors[k]}</p>;
  const digits = card.number.replace(/\s/g, '');
  const brand = digits.startsWith('4') ? 'VISA' : digits.startsWith('5') ? 'Mastercard' : digits.startsWith('6') ? 'RuPay' : isAmex(digits) ? 'Amex' : '';

  return (
    <div className="container page page--payment">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Cart', to: '/cart' }, { label: 'Checkout', to: '/checkout' }, { label: 'Payment' }]} />
      <div className="page-head">
        <h1 className="page-title">Payment</h1>
        <CheckoutSteps current={2} />
      </div>

      <div className="payment">
        <div className="card pay-panel">
          <div className="pay-methods" role="tablist" aria-label="Payment method">
            {methods.map((m) => (
              <button key={m.id} type="button" role="tab" aria-selected={method === m.id} className={`pay-method ${method === m.id ? 'is-active' : ''}`} onClick={() => { setMethod(m.id); setErrors({}); }}>
                <Icon name={m.icon} size={22} />
                <span>
                  <strong>{m.label}</strong>
                  <small>{m.note}</small>
                </span>
              </button>
            ))}
          </div>

          <form className="pay-form" onSubmit={pay} noValidate>
            {method === 'card' && (
              <div className="card-section">
                <div className="cc-preview" aria-hidden="true">
                  <span className="cc-preview__chip" />
                  <span className="cc-preview__brand">{brand}</span>
                  <span className="cc-preview__num">{card.number || '•••• •••• •••• ••••'}</span>
                  <span className="cc-preview__row">
                    <span>{card.name || 'YOUR NAME'}</span>
                    <span>{card.expiry || 'MM/YY'}</span>
                  </span>
                </div>
                <h2 className="pay-form__title">Card details</h2>
                <div className={`field ${errors.number ? 'field--invalid' : ''}`}>
                  <label htmlFor="cc-num">Card number</label>
                  <input id="cc-num" className="input" inputMode="numeric" autoComplete="cc-number" placeholder="1234 5678 9012 3456" maxLength={19} value={card.number} onChange={(e) => { setCard((c) => ({ ...c, number: formatCardNumber(e.target.value) })); if (errors.number) setErrors((er) => ({ ...er, number: undefined })); }} />
                  {err('number')}
                </div>
                <div className={`field ${errors.name ? 'field--invalid' : ''}`}>
                  <label htmlFor="cc-name">Name on card</label>
                  <input id="cc-name" className="input" autoComplete="cc-name" placeholder="As printed on the card" value={card.name} onChange={setC('name')} />
                  {err('name')}
                </div>
                <div className="pay-row">
                  <div className={`field ${errors.expiry ? 'field--invalid' : ''}`}>
                    <label htmlFor="cc-exp">Expiry date</label>
                    <input
                      id="cc-exp"
                      className="input"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      placeholder="MM/YY"
                      maxLength={5}
                      value={card.expiry}
                      onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setCard((c) => ({ ...c, expiry: v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v }));
                      }}
                    />
                    {err('expiry')}
                  </div>
                  <div className={`field ${errors.cvv ? 'field--invalid' : ''}`}>
                    <label htmlFor="cc-cvv">CVV</label>
                    <input id="cc-cvv" className="input" type="password" inputMode="numeric" autoComplete="cc-csc" placeholder={isAmex(digits) ? '4 digits on the front' : '3 digits on the back'} maxLength={isAmex(digits) ? 4 : 3} value={card.cvv} onChange={(e) => { setCard((c) => ({ ...c, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })); if (errors.cvv) setErrors((er) => ({ ...er, cvv: undefined })); }} />
                    {err('cvv')}
                  </div>
                </div>
                <label className="check">
                  <input type="checkbox" checked={card.save} onChange={(e) => setCard((c) => ({ ...c, save: e.target.checked }))} />
                  Save this card securely for faster checkout
                </label>
              </div>
            )}

            {method === 'upi' && (
              <div className="upi">
                <div>
                  <h2 className="pay-form__title">Pay with any UPI app</h2>
                  <div className={`field ${errors.upi ? 'field--invalid' : ''}`}>
                    <label htmlFor="upi-id">UPI ID</label>
                    <input id="upi-id" className="input" placeholder="yourname@okhdfcbank" value={upi} onChange={(e) => setUpi(e.target.value)} />
                    {err('upi')}
                  </div>
                  <p className="muted upi__note">You'll get a payment request in your UPI app. Approve it within 5 minutes.</p>
                </div>
                <div className="upi__qr">
                  <QrCode />
                  <p className="muted">Or scan with any UPI app</p>
                </div>
              </div>
            )}

            {method === 'netbanking' && (
              <div>
                <h2 className="pay-form__title">Choose your bank</h2>
                <div className="bank-grid">
                  {banks.map((b) => (
                    <label key={b} className={`bank ${bank === b ? 'is-active' : ''}`}>
                      <input type="radio" name="bank" checked={bank === b} onChange={() => setBank(b)} />
                      <Icon name="bank" size={18} /> {b}
                    </label>
                  ))}
                </div>
                <div className={`field bank-other ${errors.bank ? 'field--invalid' : ''}`}>
                  <label htmlFor="bank-other">Other banks</label>
                  <select id="bank-other" className="input" value={banks.includes(bank) ? '' : bank} onChange={(e) => setBank(e.target.value)}>
                    <option value="">Select another bank</option>
                    {['Bank of Baroda', 'Canara Bank', 'IDFC FIRST Bank', 'IndusInd Bank', 'Punjab National Bank', 'Yes Bank'].map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                  {err('bank')}
                </div>
              </div>
            )}

            {method === 'cod' && (
              <div className="cod">
                <h2 className="pay-form__title">Cash on delivery</h2>
                <p>Pay {formatPrice(payable)} in cash or by UPI when your order arrives. Keep exact change handy to help our delivery partner.</p>
              </div>
            )}

            <button type="submit" className="btn btn--primary btn--block pay-submit" disabled={processing}>
              {processing ? <><span className="spinner spinner--light" /> Processing payment</> : method === 'cod' ? 'Place order' : `Pay ${formatPrice(payable)}`}
            </button>
            <p className="pay-secure"><Icon name="lock" size={14} /> Payments are 256-bit encrypted. We never store your CVV.</p>
          </form>
        </div>

        <aside className="card pay-summary" aria-label="Payment summary">
          <h2 className="card__title">Amount payable</h2>
          <dl className="summary__rows">
            <div><dt>Items ({totals.count})</dt><dd>{formatPrice(totals.subtotal)}</dd></div>
            {totals.couponDiscount > 0 && <div><dt>Coupon</dt><dd className="is-green">−{formatPrice(totals.couponDiscount)}</dd></div>}
            <div><dt>Delivery</dt><dd>{totals.shipping + fee === 0 ? <span className="is-green">Free</span> : formatPrice(totals.shipping + fee)}</dd></div>
          </dl>
          <div className="summary__total">
            <span>Total</span>
            <strong>{formatPrice(payable)}</strong>
          </div>
          {checkout?.address && (
            <div className="pay-addr">
              <p className="pay-addr__label"><Icon name="pin" size={14} /> Delivering to</p>
              <p><strong>{checkout.address.name}</strong>, {checkout.address.line1}, {checkout.address.city} {checkout.address.pincode}</p>
              <button type="button" className="btn btn--link" onClick={() => navigate('/checkout')}>Change</button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
