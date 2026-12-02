import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import Modal from '../components/Modal';
import SmartImage from '../components/SmartImage';
import { COUPONS, useStore } from '../context/StoreContext';
import { deliveryLabel, formatPrice } from '../utils/format';
import '../styles/cart.css';

export function SummaryRows({ totals, coupon }) {
  return (
    <dl className="summary__rows">
      <div>
        <dt>Price ({totals.count} {totals.count === 1 ? 'item' : 'items'})</dt>
        <dd>{formatPrice(totals.mrpTotal)}</dd>
      </div>
      <div>
        <dt>Discount</dt>
        <dd className="is-green">−{formatPrice(totals.savings)}</dd>
      </div>
      {coupon && (
        <div>
          <dt>Coupon ({coupon})</dt>
          <dd className="is-green">−{formatPrice(totals.couponDiscount)}</dd>
        </div>
      )}
      {coupon && totals.couponNote && (
        <div className="summary__note">
          <dt className="visually-hidden">Coupon status</dt>
          <dd>{totals.couponNote}</dd>
        </div>
      )}
      <div>
        <dt>Delivery</dt>
        <dd>{totals.shipping === 0 ? <span className="is-green">Free</span> : formatPrice(totals.shipping)}</dd>
      </div>
    </dl>
  );
}

export default function Cart() {
  const { cartLines, totals, setQty, removeLine, coupon, update, addToWishlist, notify, addresses } = useStore();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [confirmIndex, setConfirmIndex] = useState(null);
  const navigate = useNavigate();

  const applyCoupon = (e) => {
    e.preventDefault();
    const c = COUPONS[code.trim().toUpperCase()];
    if (!c) {
      setCodeError("This code isn't valid. Try SHOP10 or FLAT500.");
      return;
    }
    if (c.min && totals.subtotal < c.min) {
      setCodeError(`Add ${formatPrice(c.min - totals.subtotal)} more to use ${c.code}.`);
      return;
    }
    setCodeError('');
    setCode('');
    update({ coupon: c.code });
    notify(`${c.code} applied: ${c.label}`);
  };

  const saveForLater = (index, line) => {
    addToWishlist(line.id);
    removeLine(index);
    notify('Moved to your wishlist', 'info');
  };

  if (cartLines.length === 0) {
    return (
      <div className="container page">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Cart' }]} />
        <EmptyState icon="cart" title="Your cart is empty" text="Items you add will show up here. Start with today's deals or pick up where you left off in your wishlist." actionLabel="Shop today's deals" actionTo="/products?deals=1" />
      </div>
    );
  }

  const pending = confirmIndex != null ? cartLines[confirmIndex] : null;
  const shipTo = addresses.find((a) => a.isDefault) || addresses[0];

  return (
    <div className="container page">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Cart' }]} />
      <div className="page-head">
        <div>
          <h1 className="page-title">Your cart</h1>
          <p className="page-sub">
            {totals.count} {totals.count === 1 ? 'item' : 'items'}
            {shipTo ? `, delivering to ${shipTo.city} ${shipTo.pincode}` : ''}
          </p>
        </div>
        <Link to="/products" className="btn btn--ghost btn--sm">
          <Icon name="arrowLeft" size={16} /> Continue shopping
        </Link>
      </div>

      <div className="cart">
        <section className="cart__lines card" aria-label="Items in your cart">
          {cartLines.map((line, i) => (
            <article key={`${line.id}-${line.size}-${line.color}`} className="cart-line">
              <Link to={`/product/${line.id}`} className="cart-line__img">
                <SmartImage src={line.product.thumb} alt={line.product.name} label={line.product.name} />
              </Link>
              <div className="cart-line__info">
                <Link to={`/product/${line.id}`} className="cart-line__name">{line.product.name}</Link>
                <p className="cart-line__variant">
                  {[line.size && `Size ${line.size}`, line.color && `Colour ${line.color}`].filter(Boolean).join(', ') || line.product.brand}
                </p>
                <p className="cart-line__eta"><Icon name="truck" size={14} /> Delivery by {deliveryLabel(3)}</p>
                <div className="cart-line__actions">
                  <button type="button" className="btn btn--link" onClick={() => saveForLater(i, line)}>Save for later</button>
                  <button type="button" className="btn btn--link cart-line__remove" onClick={() => setConfirmIndex(i)}>Remove</button>
                </div>
              </div>
              <div className="stepper stepper--sm" aria-label={`Quantity for ${line.product.name}`}>
                <button type="button" onClick={() => setQty(i, line.qty - 1)} disabled={line.qty <= 1} aria-label="Decrease quantity">
                  <Icon name="minus" size={14} />
                </button>
                <span aria-live="polite">{line.qty}</span>
                <button type="button" onClick={() => setQty(i, Math.min(10, line.qty + 1))} disabled={line.qty >= 10} aria-label="Increase quantity">
                  <Icon name="plus" size={14} />
                </button>
              </div>
              <div className="cart-line__price">
                <strong>{formatPrice(line.product.price * line.qty)}</strong>
                <s>{formatPrice(line.product.mrp * line.qty)}</s>
              </div>
            </article>
          ))}
        </section>

        <aside className="summary card" aria-label="Order summary">
          <h2 className="summary__title">Order summary</h2>
          <SummaryRows totals={totals} coupon={coupon} />

          {coupon ? (
            <div className="coupon-applied">
              <span><Icon name="tag" size={16} /> <strong>{coupon}</strong> applied</span>
              <button type="button" className="btn btn--link" onClick={() => update({ coupon: null })}>Remove</button>
            </div>
          ) : (
            <form className="coupon" onSubmit={applyCoupon} noValidate>
              <label htmlFor="coupon" className="visually-hidden">Coupon code</label>
              <div className="coupon__row">
                <input id="coupon" className="input" placeholder="Enter coupon code" value={code} onChange={(e) => setCode(e.target.value)} />
                <button type="submit" className="btn btn--ghost" disabled={!code.trim()}>Apply</button>
              </div>
              {codeError && <p className="field__error">{codeError}</p>}
            </form>
          )}

          <div className="summary__total">
            <span>Total</span>
            <strong>{formatPrice(totals.total)}</strong>
          </div>
          {totals.savings + totals.couponDiscount > 0 && (
            <p className="summary__save">You save {formatPrice(totals.savings + totals.couponDiscount)} on this order</p>
          )}
          <button type="button" className="btn btn--primary btn--block summary__cta" onClick={() => navigate('/checkout')}>
            Proceed to checkout
          </button>
          <p className="summary__secure"><Icon name="shield" size={16} /> Safe and secure payments. 100% authentic products.</p>
        </aside>
      </div>

      <Modal
        open={pending != null}
        onClose={() => setConfirmIndex(null)}
        title="Remove this item?"
        size="sm"
        className="cart-remove-overlay"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmIndex(null)}>Keep it</button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => {
                removeLine(confirmIndex);
                setConfirmIndex(null);
                notify('Item removed from your cart', 'info');
              }}
            >
              Remove
            </button>
          </>
        }
      >
        {pending && (
          <div className="remove-preview">
            <SmartImage src={pending.product.thumb} alt="" label={pending.product.name} />
            <p>{pending.product.name}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
