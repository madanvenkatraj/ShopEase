import { Link } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import Rating from '../components/Rating';
import SmartImage from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { defaultOptions, discountPct, getProduct } from '../data/products';
import { formatPrice } from '../utils/format';
import '../styles/wishlist.css';

export default function Wishlist() {
  const { wishlist, removeFromWishlist, addToCart, notify } = useStore();
  const items = wishlist.map(getProduct).filter(Boolean);

  const moveToCart = (p) => {
    addToCart(p.id, defaultOptions(p));
    removeFromWishlist(p.id);
    notify(`Moved ${p.brand} to your cart`);
  };

  const share = async () => {
    const origin = window.location.origin;
    const text = ['My ShopEase wishlist:', ...items.map((p) => `• ${p.name} – ${formatPrice(p.price)}\n  ${origin}/product/${p.id}`)].join('\n');
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: 'My ShopEase wishlist', text });
        return;
      }
      await navigator.clipboard.writeText(text);
      notify('Wishlist copied with product links. Paste it anywhere to share.');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      notify("Couldn't copy automatically. Select the product names to share them.", 'info');
    }
  };

  return (
    <div className="container page page--wishlist">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Your account', to: '/profile' }, { label: 'Wishlist' }]} />
      <div className="page-head">
        <div>
          <h1 className="page-title">My wishlist</h1>
          <p className="page-sub">{items.length} {items.length === 1 ? 'item' : 'items'} saved. Prices update automatically.</p>
        </div>
        {items.length > 0 && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={share}>
            <Icon name="globe" size={16} /> Share wishlist
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState icon="heart" title="Your wishlist is empty" text="Tap the heart on any product to save it here and keep an eye on its price." actionLabel="Discover products" actionTo="/products" />
      ) : (
        <div className="wl-grid">
          {items.map((p) => (
            <article key={p.id} className="wl-card">
              <button type="button" className="wl-card__remove" onClick={() => { removeFromWishlist(p.id); notify('Removed from your wishlist', 'info'); }} aria-label={`Remove ${p.name} from wishlist`}>
                <Icon name="close" size={16} />
              </button>
              <Link to={`/product/${p.id}`} className="wl-card__media">
                <SmartImage src={p.image} alt={p.name} label={p.name} />
              </Link>
              <div className="wl-card__body">
                <span className="pcard__brand">{p.brand}</span>
                <Link to={`/product/${p.id}`} className="wl-card__name">{p.name}</Link>
                <p className="wl-card__desc">{p.highlights.join('. ')}.</p>
                <Rating value={p.rating} count={p.reviews} />
                <div className="wl-card__price">
                  <strong>{formatPrice(p.price)}</strong>
                  <s>{formatPrice(p.mrp)}</s>
                  <span>{discountPct(p)}% off</span>
                </div>
                {p.stock === 0 ? (
                  <button type="button" className="btn btn--ghost btn--block" disabled>Out of stock</button>
                ) : (
                  <button type="button" className="btn btn--primary btn--block" onClick={() => moveToCart(p)}>
                    <Icon name="cart" size={16} /> Move to cart
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
