import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { categories } from '../data/products';
import Icon from './Icon';

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="ShopEase home">
      <svg viewBox="0 0 64 64" width="36" height="36" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="var(--peacock)" />
        <path d="M20 24h24l-2.5 22a4 4 0 0 1-4 3.5h-11a4 4 0 0 1-4-3.5z" fill="var(--marigold)" />
        <path d="M26 24v-3a6 6 0 0 1 12 0v3" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      <span className="logo__word">shop<span>ease</span></span>
    </Link>
  );
}

function AccountMenu() {
  const { user, logout, notify } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) {
    return (
      <Link to="/login" className="account-btn" aria-label="Sign in">
        <Icon name="user" size={20} />
        <span className="account-btn__text">Sign in</span>
      </Link>
    );
  }

  return (
    <div className="account" ref={ref}>
      <button type="button" className="account-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`Hi, ${user.name}. Account menu`} title={`Hi, ${user.name}`} onClick={() => setOpen((o) => !o)}>
        <Icon name="user" size={20} />
        <span className="account-btn__text">Hi, {user.name}</span>
        <Icon name="chevronDown" size={16} />
      </button>
      {open && (
        <div className="account-menu" role="menu">
          <Link role="menuitem" to="/profile" onClick={() => setOpen(false)}><Icon name="user" size={18} />My profile</Link>
          <Link role="menuitem" to="/orders" onClick={() => setOpen(false)}><Icon name="package" size={18} />Orders</Link>
          <Link role="menuitem" to="/wishlist" onClick={() => setOpen(false)}><Icon name="heart" size={18} />Wishlist</Link>
          <Link role="menuitem" to="/settings" onClick={() => setOpen(false)}><Icon name="settings" size={18} />Settings</Link>
          <Link role="menuitem" to="/admin" onClick={() => setOpen(false)}><Icon name="chart" size={18} />Admin dashboard</Link>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              logout();
              setOpen(false);
              notify('You have signed out', 'info');
              navigate('/login');
            }}
          >
            <Icon name="logout" size={18} />Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Header() {
  const { totals, wishlist, user } = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => setMenuOpen(false), [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const listingParams = new URLSearchParams(location.search);
  const onListing = location.pathname === '/products';
  const activeCat = listingParams.get('category');
  const onDeals = listingParams.get('deals') === '1';
  const searching = Boolean(listingParams.get('q'));
  const urlQuery = onListing ? listingParams.get('q') || '' : null;
  const urlCat = onListing ? listingParams.get('category') || '' : null;

  useEffect(() => {
    if (urlQuery !== null) setQ(urlQuery);
    if (urlCat !== null) setCat(categories.some((c) => c.slug === urlCat) ? urlCat : '');
  }, [urlQuery, urlCat]);

  const submit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (cat) params.set('category', cat);
    navigate(`/products?${params.toString()}`);
  };

  return (
    <>
      <div className="announce">
        <div className="container announce__inner">
          <p>Free delivery on orders above ₹499. New here? Use code <strong>SHOP10</strong> for 10% off.</p>
          <div className="announce__links">
            <span><Icon name="pin" size={14} /> Deliver to Bengaluru 560087</span>
            <Link to="/contact">Help centre</Link>
            <Link to="/orders">Track an order</Link>
          </div>
        </div>
      </div>
      <header className="site-header">
        <div className="container header-main">
          <button
            type="button"
            className="hamburger"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-drawer"
          >
            <Icon name={menuOpen ? 'close' : 'menu'} size={24} />
          </button>
          <Logo />
          <form className="search" role="search" onSubmit={submit}>
            <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Search in category" className="search__cat">
              <option value="">All</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search for headphones, sneakers, serums…"
              aria-label="Search products"
            />
            <button type="submit" className="search__btn" aria-label="Search">
              <Icon name="search" size={20} />
            </button>
          </form>
          <div className="header-actions">
            <AccountMenu />
            <Link to="/wishlist" className="icon-link" aria-label={`Wishlist, ${wishlist.length} ${wishlist.length === 1 ? 'item' : 'items'}`}>
              <Icon name="heart" size={22} />
              {wishlist.length > 0 && <span className="count" aria-hidden="true">{wishlist.length}</span>}
            </Link>
            <Link to="/cart" className="icon-link icon-link--cart" aria-label={`Cart, ${totals.count} ${totals.count === 1 ? 'item' : 'items'}`}>
              <Icon name="cart" size={22} />
              {totals.count > 0 && <span className="count count--cart" aria-hidden="true">{totals.count}</span>}
            </Link>
          </div>
        </div>
        <nav className="rail" aria-label="Categories">
          <div className="container rail__inner">
            <Link to="/products" className={`rail__link ${onListing && !activeCat && !onDeals && !searching ? 'active' : ''}`} aria-current={onListing && !activeCat && !onDeals && !searching ? 'page' : undefined}>All products</Link>
            {categories.map((c) => (
              <Link key={c.slug} to={`/products?category=${c.slug}`} className={`rail__link ${onListing && activeCat === c.slug ? 'active' : ''}`} aria-current={onListing && activeCat === c.slug ? 'page' : undefined}>{c.name}</Link>
            ))}
            <Link to="/products?deals=1" className={`rail__link rail__link--deals ${onListing && onDeals ? 'active' : ''}`} aria-current={onListing && onDeals ? 'page' : undefined}>Today&apos;s deals</Link>
            <span className="rail__spacer" />
            <NavLink to="/contact" className="rail__link rail__link--muted">Contact us</NavLink>
          </div>
        </nav>
        <div id="mobile-drawer" className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
          <nav aria-label="Mobile">
            <Link to="/">Home</Link>
            <Link to="/products">All products</Link>
            {categories.map((c) => (
              <Link key={c.slug} to={`/products?category=${c.slug}`}>{c.name}</Link>
            ))}
            <Link to="/orders">Orders</Link>
            <Link to="/wishlist">Wishlist</Link>
            <Link to="/contact">Contact us</Link>
            <Link to="/settings">Settings</Link>
            {!user && <Link to="/login">Sign in</Link>}
          </nav>
        </div>
      </header>
    </>
  );
}
