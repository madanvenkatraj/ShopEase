import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import Modal from '../components/Modal';
import ProductCard from '../components/ProductCard';
import Rating from '../components/Rating';
import SmartImage from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { categories, discountPct, getProduct, products, reviewsFor } from '../data/products';
import { deliveryLabel, formatPrice, isValidPincode, toDigits } from '../utils/format';
import '../styles/details.css';

const footChart = {
  intro: 'Measure your foot from heel to the tip of the longest toe, then match it below.',
  head: ['UK size', 'Foot length (cm)', 'EU', 'US'],
  rows: [
    ['UK 6', '24.5', '39', '7'],
    ['UK 7', '25.4', '40', '8'],
    ['UK 8', '26.2', '42', '9'],
    ['UK 9', '27.1', '43', '10'],
    ['UK 10', '27.9', '44.5', '11'],
    ['UK 11', '28.8', '45.5', '12'],
  ],
};
const apparelChart = {
  intro: 'Measure around the fullest part of your chest and your natural waistline.',
  head: ['Size', 'Chest (in)', 'Waist (in)', 'Length (in)'],
  rows: [
    ['S', '36–38', '30–32', '27'],
    ['M', '38–40', '32–34', '28'],
    ['L', '40–42', '34–36', '29'],
    ['XL', '42–44', '36–38', '30'],
    ['XXL', '44–46', '38–40', '31'],
  ],
};
const waistChart = {
  intro: 'Jeans are sized by waist in inches. Measure where you normally wear your jeans.',
  head: ['Size', 'Waist (in)', 'Waist (cm)', 'Hip (in)'],
  rows: [
    ['28', '28', '71', '36'],
    ['30', '30', '76', '38'],
    ['32', '32', '81', '40'],
    ['34', '34', '86', '42'],
    ['36', '36', '91', '44'],
  ],
};
const chartFor = (sizes = []) => (sizes[0]?.startsWith('UK') ? footChart : /^\d+$/.test(sizes[0]) ? waistChart : apparelChart);

function Specs({ product }) {
  return (
    <table className="spec-table">
      <tbody>
        {Object.entries(product.specs).map(([k, v]) => (
          <tr key={k}>
            <th scope="row">{k}</th>
            <td>{v}</td>
          </tr>
        ))}
        <tr>
          <th scope="row">Brand</th>
          <td>{product.brand}</td>
        </tr>
        <tr>
          <th scope="row">Item code</th>
          <td>SE{product.id}IN</td>
        </tr>
      </tbody>
    </table>
  );
}

function Reviews({ product }) {
  const reviews = reviewsFor(product);
  const dist = [68, 19, 7, 3, 3];
  return (
    <div className="reviews">
      <div className="reviews__summary">
        <strong>{product.rating.toFixed(1)}</strong>
        <Rating value={product.rating} />
        <p className="muted">{product.reviews.toLocaleString('en-IN')} verified ratings</p>
        <ul className="reviews__bars">
          {dist.map((pct, i) => (
            <li key={i}>
              <span>{5 - i} star</span>
              <span className="bar"><span style={{ width: `${pct}%` }} /></span>
              <span>{pct}%</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="reviews__list">
        {reviews.map((r) => (
          <article key={r.name} className="review">
            <div className="review__top">
              <Rating value={r.rating} />
              <strong>{r.title}</strong>
            </div>
            <p>{r.text}</p>
            <p className="review__meta">{r.name}, {r.city}. Reviewed on {r.date}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function ProductDetails() {
  const { id } = useParams();
  const product = getProduct(id);
  const navigate = useNavigate();
  const { addToCart, isWishlisted, toggleWishlist, notify } = useStore();

  const [active, setActive] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('description');
  const [guideOpen, setGuideOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [pinResult, setPinResult] = useState(null);
  const [sizeError, setSizeError] = useState('');

  useEffect(() => {
    setActive(0);
    setSize('');
    setColor(product?.colors?.[0] || '');
    setQty(1);
    setTab('description');
    setPinResult(null);
    setSizeError('');
  }, [id, product]);

  if (!product) {
    return (
      <div className="container page">
        <EmptyState icon="search" title="We couldn't find that product" text="It may have been removed or the link is incorrect." actionLabel="Browse products" actionTo="/products" />
      </div>
    );
  }

  const cat = categories.find((c) => c.slug === product.category);
  const off = discountPct(product);
  const wished = isWishlisted(product.id);
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  const maxQty = Math.max(1, Math.min(product.stock, 10));
  const soldOut = product.stock === 0;

  const validateOptions = () => {
    if (soldOut) return false;
    if (product.sizes && !size) {
      setSizeError('Select a size to continue');
      return false;
    }
    return true;
  };

  const handleAdd = () => {
    if (!validateOptions()) return;
    addToCart(product.id, { quantity: qty, size: size || undefined, color: color || undefined });
    notify(`Added ${qty} × ${product.brand} to your cart`);
  };

  const handleBuy = () => {
    if (!validateOptions()) return;
    addToCart(product.id, { qty, size: size || undefined, color: color || undefined });
    navigate('/checkout');
  };

  const checkPin = (e) => {
    e.preventDefault();
    if (!isValidPincode(pin)) {
      setPinResult({ ok: false, text: 'Enter a valid 6-digit pin code' });
      return;
    }
    const days = Number(pin[5]) % 3 === 0 ? 2 : 4;
    const fee = product.price >= 499 ? 'Free delivery on this item.' : 'Free delivery on orders above ₹499.';
    setPinResult({ ok: true, text: `Delivery by ${deliveryLabel(days)}. ${fee}` });
  };

  return (
    <div className="container page pd">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: cat?.name || 'Products', to: cat ? `/products?category=${cat.slug}` : '/products' }, { label: product.name }]} />

      <div className="pd__grid">
        <div className="gallery">
          <div className="gallery__thumbs" role="list">
            {product.gallery.map((src, i) => (
              <button
                key={src}
                type="button"
                role="listitem"
                className={`gallery__thumb ${active === i ? 'is-active' : ''}`}
                onClick={() => setActive(i)}
                aria-label={`Show image ${i + 1} of ${product.gallery.length}`}
                aria-pressed={active === i}
              >
                <SmartImage src={src} alt="" label={product.name} />
              </button>
            ))}
          </div>
          <div className="gallery__main">
            <SmartImage src={product.gallery[active] || product.image} alt={product.name} label={product.name} />
            {off >= 10 && <span className="hangtag hangtag--rani">{off}% off</span>}
          </div>
        </div>

        <div className="pd-info">
          <Link to={`/products?q=${encodeURIComponent(product.brand)}`} className="pd-info__brand">Visit the {product.brand} store</Link>
          <h1 className="pd-info__title">{product.name}</h1>
          <div className="pd-info__meta">
            <Rating value={product.rating} count={product.reviews} size="lg" />
            {product.badge && <span className="badge badge--info">{product.badge}</span>}
          </div>

          <div className="pd-price">
            <strong>{formatPrice(product.price)}</strong>
            <span className="pd-mrp">M.R.P. {formatPrice(product.mrp)}</span>
            <span className="pd-off">{off}% off</span>
            <p className="muted">Inclusive of all taxes. EMI from {formatPrice(Math.ceil(product.price / 12))}/month.</p>
          </div>

          <ul className="pd-offers">
            <li><Icon name="tag" size={16} /> 10% instant discount with HDFC Bank credit cards, up to ₹1,500</li>
            <li><Icon name="tag" size={16} /> Extra 10% off your first order with code SHOP10</li>
          </ul>

          {product.colors && (
            <div className="pd-option">
              <p className="pd-option__label">Colour: <strong>{color}</strong></p>
              <div className="pd-option__chips">
                {product.colors.map((c) => (
                  <button key={c} type="button" className={`chip ${color === c ? 'is-active' : ''}`} onClick={() => setColor(c)} aria-pressed={color === c}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.sizes && (
            <div className="pd-option">
              <div className="pd-option__row">
                <p className="pd-option__label">Size: <strong>{size || 'Select'}</strong></p>
                {product.category === 'fashion' || product.category === 'sports' ? (
                  <button type="button" className="btn btn--link" onClick={() => setGuideOpen(true)}>Size guide</button>
                ) : null}
              </div>
              <div className="pd-option__chips">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`chip chip--size ${size === s ? 'is-active' : ''}`}
                    onClick={() => {
                      setSize(s);
                      setSizeError('');
                    }}
                    aria-pressed={size === s}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {sizeError && <p className="field__error"><Icon name="alert" size={14} /> {sizeError}</p>}
            </div>
          )}

          <div className="pd-stock">
            {product.stock === 0 ? (
              <span className="badge badge--danger">Out of stock</span>
            ) : product.stock <= 10 ? (
              <span className="badge badge--warning">Only {product.stock} left</span>
            ) : (
              <span className="badge badge--success">In stock</span>
            )}
          </div>

          <div className="pd-buy">
            <div className="stepper" role="group" aria-label="Quantity">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={soldOut || qty <= 1} aria-label="Decrease quantity">
                <Icon name="minus" size={16} />
              </button>
              <span aria-live="polite">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={soldOut || qty >= maxQty} aria-label="Increase quantity">
                <Icon name="plus" size={16} />
              </button>
            </div>
            <button type="button" className="btn btn--primary pd-buy__cta" onClick={handleAdd} disabled={soldOut}>
              <Icon name="cart" size={18} /> {soldOut ? 'Out of stock' : 'Add to cart'}
            </button>
            <button type="button" className="btn btn--accent pd-buy__cta" onClick={handleBuy} disabled={soldOut}>Buy now</button>
            <button
              type="button"
              className={`pd-wish ${wished ? 'is-active' : ''}`}
              onClick={() => {
                const added = toggleWishlist(product.id);
                notify(added ? 'Saved to your wishlist' : 'Removed from your wishlist', added ? 'success' : 'info');
              }}
              aria-pressed={wished}
              aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
            >
              <Icon name="heart" size={20} fill={wished ? 'currentColor' : 'none'} />
            </button>
          </div>

          <form className="pd-delivery" onSubmit={checkPin} noValidate>
            <label htmlFor="pin" className="pd-option__label"><Icon name="pin" size={16} /> Check delivery</label>
            <div className="pd-delivery__row">
              <input id="pin" className="input" inputMode="numeric" maxLength={8} autoComplete="postal-code" placeholder="Enter pin code" value={pin} onChange={(e) => setPin(toDigits(e.target.value, 6))} />
              <button type="submit" className="btn btn--ghost">Check</button>
            </div>
            {pinResult && <p className={pinResult.ok ? 'pd-delivery__ok' : 'field__error'}>{pinResult.text}</p>}
          </form>

          <ul className="pd-trust">
            <li><Icon name="returns" size={18} /> 7-day returns</li>
            <li><Icon name="shield" size={18} /> {product.specs.Warranty && product.specs.Warranty !== 'NA' ? `${product.specs.Warranty} warranty` : 'Quality checked'}</li>
            <li><Icon name="truck" size={18} /> Ships in 24 hours</li>
          </ul>
        </div>
      </div>

      <section className="pd-tabs">
        <div className="tabs" role="tablist">
          {[
            ['description', 'Description'],
            ['specs', 'Specifications'],
            ['reviews', `Reviews (${product.reviews.toLocaleString('en-IN')})`],
          ].map(([key, label]) => (
            <button key={key} id={`pd-tab-${key}`} type="button" role="tab" className="tab" aria-selected={tab === key} aria-controls="pd-tabpanel" onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>
        <div className="pd-tabs__panel" role="tabpanel" id="pd-tabpanel" aria-labelledby={`pd-tab-${tab}`}>
          {tab === 'description' && (
            <div className="pd-desc">
              <p>{product.description}</p>
              <h3>Highlights</h3>
              <ul>
                {product.highlights.map((h) => (
                  <li key={h}><Icon name="check" size={16} /> {h}</li>
                ))}
              </ul>
            </div>
          )}
          {tab === 'specs' && <Specs product={product} />}
          {tab === 'reviews' && <Reviews product={product} />}
        </div>
      </section>

      {related.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>More in {cat?.name}</h2>
            <Link to={`/products?category=${product.category}`}>View all</Link>
          </div>
          <div className="product-grid">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <Modal open={guideOpen} onClose={() => setGuideOpen(false)} title="Size guide" size="lg">
        <p className="muted" style={{ marginBottom: 14 }}>{chartFor(product.sizes).intro}</p>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                {chartFor(product.sizes).head.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chartFor(product.sizes).rows.map((r) => (
                <tr key={r[0]}>
                  {r.map((c, ci) => (
                    <td key={ci}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}
