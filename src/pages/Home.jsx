import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductCard from '../components/ProductCard';
import Rating from '../components/Rating';
import SmartImage from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { categories, defaultOptions, discountPct, heroImages, products } from '../data/products';
import { formatPrice, isValidEmail } from '../utils/format';
import '../styles/home.css';

const catOffers = {
  electronics: 'Up to 40% off',
  fashion: 'Up to 70% off plus an extra 10% with code SHOP10',
  home: 'Starting ₹299',
  beauty: 'Buy 2, get 1 free on top skincare brands this week',
  sports: 'Up to 65% off',
  books: 'Bestsellers under ₹499',
  toys: 'Up to 35% off',
  grocery: 'Fresh picks with free same-day delivery in metro cities',
};

function useCountdown() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const diff = Math.max(0, end.getTime() - now);
  const h = Math.floor(diff / 3.6e6);
  const m = Math.floor((diff % 3.6e6) / 6e4);
  const s = Math.floor((diff % 6e4) / 1000);
  return [h, m, s].map((n) => String(n).padStart(2, '0'));
}

const brands = ['Sony', 'Apple', 'Nike', "Levi's", 'Samsung', 'boAt', 'LEGO', 'Minimalist', 'Fossil', 'JBL'];

export default function Home() {
  const { addToCart, notify, subscribeNewsletter, backend } = useStore();
  const navigate = useNavigate();
  const [h, m, s] = useCountdown();
  const [email, setEmail] = useState('');
  const [newsErr, setNewsErr] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const deals = useMemo(
    () => [...products].filter((p) => p.stock > 0).sort((a, b) => discountPct(b) - discountPct(a)).slice(0, 4),
    [],
  );
  const trending = useMemo(() => products.filter((p) => [101, 201, 401, 106, 305, 601, 204, 502].includes(p.id)), []);
  const recommended = useMemo(() => products.filter((p) => [104, 203, 302, 402, 702, 802, 207, 108].includes(p.id)), []);

  // QA-015: add exactly the deal that was clicked
  const addDeal = (product) => {
    addToCart(product.id, defaultOptions(product));
    notify(`Added ${product.brand} deal to your cart`);
  };

  const subscribe = async (e) => {
    e.preventDefault();
    if (subscribing) return;
    if (!isValidEmail(email)) {
      setNewsErr('Enter an email address like name@example.com');
      return;
    }
    setNewsErr('');
    setSubscribing(true);
    const res = await subscribeNewsletter(email);
    setSubscribing(false);
    if (!res.ok) {
      setNewsErr(res.error);
      return;
    }
    setEmail('');
    if (res.mailed === false) {
      notify(
        res.already
          ? "You're already subscribed, but we couldn't send the confirmation email. Please try again later."
          : "You're subscribed, but we couldn't send the confirmation email. Please try again later.",
        'error',
      );
    } else if (res.already) {
      notify("You're already subscribed.");
    } else {
      notify(backend === 'supabase' ? 'You are subscribed. Check your inbox for a confirmation email.' : 'You are subscribed.');
    }
  };

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <p className="hero__kicker"><Icon name="sparkle" size={16} /> The Winter Bazaar is live until 15 December</p>
            <h1 className="hero__title">Shop the whole bazaar from your sofa.</h1>
            <p className="hero__sub">
              Headphones, handlooms, skincare and sofas from 1,200+ brands you already trust. Prices checked daily, delivery to 19,000 pin codes, and returns that take one tap.
            </p>
            <div className="hero__ctas">
              <button type="button" className="btn btn--primary" onClick={() => navigate('/products?deals=1')}>Shop today&apos;s deals</button>
              <Link to="/products" className="btn btn--ghost">Browse all products</Link>
            </div>
            <ul className="hero__trust">
              <li><Icon name="truck" size={18} /> Free delivery over ₹499</li>
              <li><Icon name="returns" size={18} /> 7-day easy returns</li>
              <li><Icon name="shield" size={18} /> Secure payments</li>
            </ul>
          </div>
          <div className="hero__visual">
            <SmartImage className="hero__img" src={heroImages.main} alt="Shopper carrying bags after a festive sale" label="ShopEase" />
            <Link to="/product/101" className="hero__float hero__float--a">
              <SmartImage src={heroImages.tiles[0]} alt="Sony WH-1000XM5 headphones" label="Sony" />
              <span>
                <strong>{formatPrice(26990)}</strong>
                <small>Sony WH-1000XM5</small>
              </span>
              <em className="hangtag hangtag--rani">23% off</em>
            </Link>
            <Link to="/product/201" className="hero__float hero__float--b">
              <SmartImage src={heroImages.tiles[1]} alt="Nike Pegasus 40 running shoes" label="Nike" />
              <span>
                <strong>{formatPrice(9695)}</strong>
                <small>Nike Pegasus 40</small>
              </span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section-head">
          <div>
            <h2>Shop by category</h2>
            <p>Eight aisles, one checkout.</p>
          </div>
          <Link to="/products">See all products</Link>
        </div>
        <div className="cat-grid">
          {categories.map((c) => (
            <Link key={c.slug} to={`/products?category=${c.slug}`} className="cat-card">
              <span className="cat-card__img" style={{ background: c.tint }}>
                <SmartImage src={c.image} alt="" label={c.name} tint={c.tint} />
              </span>
              <strong>{c.name}</strong>
              <small>{catOffers[c.slug]}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="section container">
        <div className="deals">
          <div className="deals__head">
            <div>
              <h2>Deals of the day</h2>
              <p>Prices reset at midnight. Grab them while the timer runs.</p>
            </div>
            <div className="timer" aria-label={`Ends in ${h} hours ${m} minutes ${s} seconds`}>
              <span><b>{h}</b>hrs</span>
              <span><b>{m}</b>min</span>
              <span><b>{s}</b>sec</span>
            </div>
          </div>
          <div className="deals__grid">
            {deals.map((p, i) => (
              <article key={p.id} className="deal">
                <Link to={`/product/${p.id}`} className="deal__media">
                  <SmartImage src={p.image} alt={p.name} label={p.name} />
                  <span className="hangtag hangtag--rani">{discountPct(p)}% off</span>
                </Link>
                <div className="deal__body">
                  <Link to={`/product/${p.id}`} className="deal__name">{p.name}</Link>
                  <Rating value={p.rating} count={p.reviews} />
                  <div className="deal__price">
                    <strong>{formatPrice(p.price)}</strong>
                    <s>{formatPrice(p.mrp)}</s>
                  </div>
                  <div className="deal__stock">
                    <span style={{ width: `${Math.min(92, 40 + i * 14)}%` }} />
                  </div>
                  <small className="muted">{Math.min(92, 40 + i * 14)}% claimed</small>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => addDeal(p)}
                  >
                    Add to cart
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section container promos">
        <Link to="/products?category=electronics" className="promo promo--tech">
          <div className="promo__copy">
            <h3>MacBook Air M3, now from {formatPrice(104900)}</h3>
            <p>Plus up to ₹10,000 instant discount with HDFC cards.</p>
            <span className="btn btn--accent btn--sm">Shop laptops</span>
          </div>
          <SmartImage src={heroImages.promoElectronics} alt="MacBook Air on a desk" label="MacBook Air" className="promo__img" />
        </Link>
        <Link to="/products?category=fashion" className="promo promo--fashion">
          <div className="promo__copy">
            <h3>The winter wardrobe edit</h3>
            <p>Hoodies, denim and sneakers from ₹599.</p>
            <span className="btn btn--accent btn--sm">Shop fashion</span>
          </div>
          <SmartImage src={heroImages.promoFashion} alt="Clothing rack in a store" label="Fashion" className="promo__img promo__img--contained" />
        </Link>
      </section>

      <section className="section section--trending container">
        <div className="section-head">
          <div>
            <h2>Trending this week</h2>
            <p>What shoppers in your city are adding to cart.</p>
          </div>
          <Link to="/products">View all</Link>
        </div>
        <div className="product-grid">
          {trending.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <div className="container">
        <section className="brands" aria-label="Popular brands">
          <p>Official stores on ShopEase</p>
          <ul>
            {brands.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="section container">
        <div className="section-head">
          <div>
            <h2>Recommended for you</h2>
            <p>Based on what you browsed recently.</p>
          </div>
        </div>
        <div className="reco">
          {recommended.map((p) => (
            <Link key={p.id} to={`/product/${p.id}`} className="reco__card">
              <SmartImage src={p.thumb} alt={p.name} label={p.name} />
              <span className="reco__name">{p.name}</span>
              {p.badge && <span className="badge badge--info">{p.badge}</span>}
              <strong>{formatPrice(p.price)}</strong>
            </Link>
          ))}
        </div>
      </section>

      <section className="container">
        <div className="newsletter">
          <div>
            <h2>Get Thursday drops before everyone else</h2>
            <p>We&apos;ll send a confirmation to your inbox. No spam.</p>
          </div>
          <form onSubmit={subscribe} noValidate className="newsletter__form">
            <label htmlFor="nl-email" className="visually-hidden">Email address</label>
            <input
              id="nl-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (newsErr) setNewsErr('');
              }}
            />
            <button type="submit" className="btn btn--accent" disabled={subscribing}>{subscribing ? 'Subscribing…' : 'Subscribe'}</button>
            {newsErr && <p className="newsletter__err">{newsErr}</p>}
          </form>
        </div>
      </section>
    </div>
  );
}
