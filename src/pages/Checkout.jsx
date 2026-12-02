import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import PageLoader from '../components/PageLoader';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import SmartImage from '../components/SmartImage';
import { DELIVERY_SPEEDS, sameDayDays, useStore } from '../context/StoreContext';
import { formatPrice, isValidPhone, isValidPincode, toDigits, toMobile } from '../utils/format';
import { SummaryRows } from './Cart';
import '../styles/checkout.css';

export const STATES = ['Andhra Pradesh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal'];

// QA-064: every option has its own value
const speeds = [
  { id: 'standard', label: 'Standard delivery', note: '3–5 business days', fee: DELIVERY_SPEEDS.standard.fee },
  { id: 'express', label: 'Express delivery', note: '1–2 business days', fee: DELIVERY_SPEEDS.express.fee },
  { id: 'sameday', label: 'Same-day delivery', note: 'Today by 9 PM, order before 1 PM', fee: DELIVERY_SPEEDS.sameday.fee },
];

const speedNote = (o) => (o.id === 'sameday' && sameDayDays() > 0 ? 'Tomorrow by 9 PM (same-day cut-off is 1 PM)' : o.note);

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CheckoutSteps({ current }) {
  const steps = ['Cart', 'Address', 'Payment'];
  return (
    <ol className="steps">
      {steps.map((s, i) => (
        <li key={s} className={i < current ? 'is-done' : i === current ? 'is-current' : ''}>
          <span>{i < current ? <Icon name="check" size={14} stroke={3} /> : i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}

function DatePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [view, setView] = useState(() => {
    const start = value || new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    return new Date(start.getFullYear(), start.getMonth(), 1);
  });
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const year = view.getFullYear();
  const month = view.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = new Date(year, month, 1).getDay();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const minDate = new Date(today);
  minDate.setDate(minDate.getDate() + 1);
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + 30);

  return (
    <div className="datepicker" ref={ref}>
      <button type="button" className="input datepicker__trigger" onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open}>
        <Icon name="calendar" size={18} />
        {value ? value.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Any day works for me'}
      </button>
      {open && (
        <div className="datepicker__pop" role="dialog" aria-label="Choose a delivery date">
          <div className="datepicker__head">
            <button type="button" className="icon-btn" onClick={() => setView(new Date(year, month - 1, 1))} disabled={year === minDate.getFullYear() && month === minDate.getMonth()} aria-label="Previous month">
              <Icon name="chevronLeft" size={18} />
            </button>
            <strong>{view.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</strong>
            <button type="button" className="icon-btn" onClick={() => setView(new Date(year, month + 1, 1))} disabled={year === maxDate.getFullYear() && month === maxDate.getMonth()} aria-label="Next month">
              <Icon name="chevronRight" size={18} />
            </button>
          </div>
          <div className="datepicker__grid">
            {WEEKDAYS.map((d) => (
              <span key={d} className="datepicker__dow">{d}</span>
            ))}
            {cells.map((d, i) => {
              if (!d) return <span key={`e${i}`} />;
              const date = new Date(year, month, d);
              const disabled = date < minDate || date > maxDate;
              const selected = value && date.toDateString() === value.toDateString();
              return (
                <button
                  key={d}
                  type="button"
                  disabled={disabled}
                  aria-label={date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  aria-pressed={Boolean(selected)}
                  className={`datepicker__day ${selected ? 'is-selected' : ''}`}
                  onClick={() => {
                    onChange(date);
                    setOpen(false);
                  }}
                >
                  {d}
                </button>
              );
            })}
          </div>
          {value && (
            <button type="button" className="btn btn--link datepicker__clear" onClick={() => onChange(null)}>Clear date</button>
          )}
        </div>
      )}
    </div>
  );
}

const blank = { name: '', phone: '', pincode: '', city: '', state: '', line1: '', line2: '', label: 'Home' };

export default function Checkout() {
  const { cartLines, totals, coupon, addresses, update, user, checkout, authReady, backend } = useStore();
  const navigate = useNavigate();
  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
  const [addrId, setAddrId] = useState(() => {
    const prev = checkout?.address?.id;
    if (prev && addresses.some((a) => a.id === prev)) return prev;
    return defaultAddr ? defaultAddr.id : 'new';
  });
  const [form, setForm] = useState({ ...blank, name: user?.name || '', phone: user?.phone || '' });
  const [errors, setErrors] = useState({});
  const [speed, setSpeed] = useState(() => (checkout?.speed && DELIVERY_SPEEDS[checkout.speed] ? checkout.speed : 'standard'));
  const [date, setDate] = useState(() => (checkout?.date ? new Date(checkout.date) : null));

  // Addresses arrive after the account loads (Supabase): pick the default once.
  useEffect(() => {
    if (addrId === 'new' && defaultAddr && !form.line1) setAddrId(defaultAddr.id);
  }, [defaultAddr?.id]); // run only when the default address appears

  if (!authReady) return <PageLoader />;

  if (backend === 'supabase' && !user) {
    return <Navigate to="/login" replace state={{ from: '/checkout' }} />;
  }

  if (cartLines.length === 0) {
    return (
      <div className="container page">
        <EmptyState icon="cart" title="There's nothing to check out yet" text="Add a few items to your cart and come back here to choose delivery." actionLabel="Browse products" actionTo="/products" />
      </div>
    );
  }

  const fee = speeds.find((s) => s.id === speed)?.fee || 0;
  const set = (k) => (e) => {
    const raw = e.target.value;
    const v = k === 'phone' ? toMobile(raw) : k === 'pincode' ? toDigits(raw, 6) : raw;
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Enter the full name of the person receiving the order';
    if (!isValidPhone(form.phone)) e.phone = 'Enter a 10-digit mobile number';
    if (!isValidPincode(form.pincode)) e.pincode = 'Enter a valid 6-digit pin code';
    if (!form.city.trim()) e.city = 'Enter a city';
    if (!form.line1.trim()) e.line1 = 'Enter house number and street';
    if (!form.state) e.state = 'Select a state';
    return e;
  };

  const submit = (e) => {
    e.preventDefault();
    let address = addresses.find((a) => a.id === addrId);
    if (addrId === 'new') {
      const errs = validate();
      setErrors(errs);
      if (Object.keys(errs).length) {
        document.querySelector('.field--invalid input, .field--invalid select')?.focus();
        return;
      }
      address = {
        ...form,
        name: form.name.trim(),
        city: form.city.trim(),
        line1: form.line1.trim(),
        line2: form.line2.trim(),
        id: `a${Date.now()}`,
        isDefault: addresses.length === 0,
      };
      update((s) => ({ addresses: [...s.addresses, address] }));
    }
    if (!address) {
      setAddrId('new');
      return;
    }
    update({ checkout: { address, speed, deliveryFee: fee, date: date ? date.toISOString() : null } });
    navigate('/payment');
  };

  const field = (key, label, props = {}, required = true) => (
    <div className={`field ${errors[key] ? 'field--invalid' : ''} ${props.wide ? 'span-2' : ''}`}>
      <label htmlFor={`co-${key}`}>{label}{required && <span className="req">*</span>}</label>
      <input id={`co-${key}`} className="input" value={form[key]} onChange={set(key)} {...props.input} />
      {errors[key] && <p className="field__error"><Icon name="alert" size={14} /> {errors[key]}</p>}
    </div>
  );

  return (
    <div className="container page page--checkout">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Cart', to: '/cart' }, { label: 'Checkout' }]} />
      <div className="page-head">
        <h1 className="page-title">Checkout</h1>
        <CheckoutSteps current={1} />
      </div>

      <form className="checkout" onSubmit={submit} noValidate>
        <div className="checkout__main">
          <section className="card">
            <h2 className="card__title">Delivery address</h2>
            <div className="addr-options">
              {addresses.map((a) => (
                <label key={a.id} className={`addr-option ${addrId === a.id ? 'is-active' : ''}`}>
                  <input type="radio" name="addr" checked={addrId === a.id} onChange={() => setAddrId(a.id)} />
                  <span>
                    <span className="addr-option__name"><strong>{a.name}</strong> <span className="badge badge--neutral">{a.label}</span></span>
                    <span className="addr-option__text">{a.line1}, {a.line2 ? `${a.line2}, ` : ''}{a.city}, {a.state} {a.pincode}</span>
                    <span className="muted">Phone {a.phone}</span>
                  </span>
                </label>
              ))}
              <label className={`addr-option addr-option--new ${addrId === 'new' ? 'is-active' : ''}`}>
                <input type="radio" name="addr" checked={addrId === 'new'} onChange={() => setAddrId('new')} />
                <span><strong>Deliver to a new address</strong></span>
              </label>
            </div>

            {addrId === 'new' && (
              <div className="form-grid new-addr">
                {field('name', 'Full name', { input: { autoComplete: 'name', placeholder: 'As on your ID' } })}
                {field('phone', 'Mobile number', { input: { inputMode: 'numeric', maxLength: 16, autoComplete: 'tel-national', placeholder: '10-digit mobile number' } })}
                {field('pincode', 'Pin code', { input: { inputMode: 'numeric', maxLength: 8, autoComplete: 'postal-code', placeholder: '6-digit pin code' } })}
                {field('city', 'City', { input: { autoComplete: 'address-level2', placeholder: 'e.g. Pune' } })}
                {field('line1', 'House number and street', { wide: true, input: { autoComplete: 'address-line1', placeholder: 'Flat, house no., building, street' } })}
                {field('line2', 'Area and landmark', { wide: true, input: { autoComplete: 'address-line2', placeholder: 'Optional, e.g. near City Mall' } }, false)}
                <div className={`field ${errors.state ? 'field--invalid' : ''}`}>
                  <label htmlFor="co-state">State<span className="req">*</span></label>
                  <select id="co-state" className="input" value={form.state} onChange={set('state')}>
                    <option value="">Select state</option>
                    {STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  {errors.state && <p className="field__error"><Icon name="alert" size={14} /> {errors.state}</p>}
                </div>
                <div className="field">
                  <span className="field-label">Address type</span>
                  <div className="seg">
                    {['Home', 'Work', 'Other'].map((t) => (
                      <button key={t} type="button" className={`chip ${form.label === t ? 'is-active' : ''}`} onClick={() => setForm((f) => ({ ...f, label: t }))} aria-pressed={form.label === t}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="card__title">Delivery speed</h2>
            <div className="speed-options" role="radiogroup" aria-label="Delivery speed">
              {speeds.map((o) => (
                <label key={o.id} className={`speed ${speed === o.id ? 'is-active' : ''}`}>
                  <input type="radio" name="speed" value={o.id} checked={speed === o.id} onChange={() => setSpeed(o.id)} />
                  <span className="speed__text">
                    <strong>{o.label}</strong>
                    <span className="muted">{speedNote(o)}</span>
                  </span>
                  <span className="speed__fee">{o.fee ? formatPrice(o.fee) : 'Free'}</span>
                </label>
              ))}
            </div>
          </section>

          <section className="card">
            <h2 className="card__title">Preferred delivery date</h2>
            <p className="muted checkout__hint">Optional. We'll try to deliver on this day; you'll get an SMS on the morning of delivery.</p>
            <DatePicker value={date} onChange={setDate} />
          </section>

          <div className="checkout__actions">
            <Link to="/cart" className="btn btn--ghost"><Icon name="arrowLeft" size={16} /> Back to cart</Link>
            <button type="submit" className="btn btn--primary checkout__next">Continue to payment</button>
          </div>
        </div>

        <aside className="checkout__summary card" aria-label="Order summary">
          <h2 className="card__title">Order summary</h2>
          <ul className="mini-lines">
            {cartLines.map((l) => (
              <li key={`${l.id}-${l.size}-${l.color}`}>
                <SmartImage src={l.product.thumb} alt="" label={l.product.name} />
                <span>
                  <span className="mini-lines__name">{l.product.name}</span>
                  <span className="muted">Qty {l.qty}</span>
                </span>
                <strong>{formatPrice(l.product.price * l.qty)}</strong>
              </li>
            ))}
          </ul>
          <SummaryRows totals={totals} coupon={coupon} />
          {fee > 0 && (
            <div className="summary-extra">
              <span>Delivery speed</span>
              <span>{formatPrice(fee)}</span>
            </div>
          )}
          <div className="summary__total">
            <span>Total</span>
            <strong>{formatPrice(totals.total + fee)}</strong>
          </div>
        </aside>
      </form>
    </div>
  );
}
