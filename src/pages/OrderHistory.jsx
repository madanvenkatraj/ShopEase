import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import PageLoader from '../components/PageLoader';
import SmartImage from '../components/SmartImage';
import { etaLabel, useStore } from '../context/StoreContext';
import { getProduct } from '../data/products';
import { daysFromToday, formatDate, formatPrice, isoToDate, toISODate } from '../utils/format';
import { downloadInvoice } from '../utils/invoice';
import '../styles/orders.css';

const FILTERS = ['All', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'];

export const statusTone = {
  Delivered: 'success',
  Shipped: 'info',
  Processing: 'warning',
  Pending: 'neutral',
  Cancelled: 'danger',
  Returned: 'neutral',
};

const plusDays = (iso, n) => {
  const d = isoToDate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
};

// Expected arrival: stored ETA, never earlier than today for open orders.
const arrivalFor = (o) => {
  const eta = o.eta || plusDays(o.date, o.status === 'Shipped' ? 4 : 6);
  const today = daysFromToday(0);
  return eta < today ? today : eta;
};

const statusNote = (o) => {
  if (o.status === 'Delivered') {
    return `Delivered on ${isoToDate(o.deliveredOn || plusDays(o.date, 3)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
  }
  if (o.status === 'Cancelled') return 'Cancelled at your request. Refund completed to the original payment method.';
  if (o.status === 'Returned') return 'Returned. Refund completed to the original payment method.';
  return `Arriving by ${etaLabel(arrivalFor(o))}`;
};

const emptyFor = {
  Processing: ['No orders being processed', "Orders show up here while we pack them. Everything you've ordered has already moved on."],
  Shipped: ['No orders on the way', 'Shipped orders appear here with live tracking until they reach you.'],
  Delivered: ['No delivered orders yet', 'Orders appear here once they reach you.'],
  Cancelled: ['No cancelled orders', "You haven't cancelled any orders."],
  Returned: ['No returned orders', 'Orders you send back show up here. You can return most items within 7 days of delivery.'],
};

function Tracking({ order }) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="oh-track" role="status">
        <span className="spinner" />
        <span>Fetching live tracking from the courier partner…</span>
      </div>
    );
  }

  const placed = order.date;
  const eta = order.status === 'Delivered' ? order.deliveredOn || plusDays(placed, 3) : arrivalFor(order);
  const reached = { Processing: 1, Shipped: 3, Delivered: 5 }[order.status] ?? 1;
  const steps = [
    ['Order placed', formatDate(placed)],
    ['Packed', reached >= 2 ? formatDate(plusDays(placed, 1)) : 'Being packed at the fulfilment centre'],
    ['Shipped', reached >= 3 ? formatDate(plusDays(placed, 1)) : 'Not shipped yet'],
    ['Out for delivery', reached >= 4 ? formatDate(eta) : `Expected ${etaLabel(eta)}`],
    ['Delivered', reached >= 5 ? formatDate(eta) : `By ${etaLabel(eta)}`],
  ];

  return (
    <div className="oh-track oh-track--steps" role="status">
      <p className="oh-track__meta">
        <Icon name="truck" size={16} /> Courier: ShopEase Express. Tracking ID <strong>{order.id.replace('-', '')}IN</strong>
      </p>
      <ol className="oh-steps">
        {steps.map(([label, note], i) => (
          <li key={label} className={i < reached ? 'is-done' : i === reached ? 'is-current' : ''}>
            <span className="oh-steps__dot">{i < reached ? <Icon name="check" size={12} stroke={3} /> : null}</span>
            <span className="oh-steps__text">
              <strong>{label}</strong>
              <small>{note}</small>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function OrderHistory() {
  const { orders, addToCart, notify, user, authReady } = useStore();
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [tracking, setTracking] = useState(null);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f, f === 'All' ? orders.length : orders.filter((o) => o.status === f).length])), [orders]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter !== 'All' && o.status !== filter) return false;
      if (q && !o.id.toLowerCase().includes(q) && !o.items.some((i) => i.name.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [orders, filter, query]);

  if (!authReady) return <PageLoader />;

  if (!user) {
    return (
      <div className="container page">
        <EmptyState icon="package" title="Sign in to see your orders" text="Track deliveries, download invoices and reorder in one tap once you sign in." actionLabel="Sign in" actionTo="/login" />
      </div>
    );
  }

  const buyAgain = (o) => {
    const available = o.items.filter((i) => getProduct(i.id)?.stock > 0);
    available.forEach((i) => addToCart(i.id, { qty: i.qty, size: i.size, color: i.color }));
    if (!available.length) {
      notify('These items are out of stock right now', 'error');
      return;
    }
    const skipped = o.items.length - available.length;
    notify(`Added ${available.length} ${available.length === 1 ? 'item' : 'items'} from ${o.id} to your cart${skipped ? ` (${skipped} out of stock)` : ''}`);
  };

  // QA-072: the invoice downloads as a PDF
  const invoice = (o) => {
    downloadInvoice(o, user);
    notify(`Invoice for ${o.id} downloaded`);
  };

  return (
    <div className="container page page--orders">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Your account', to: '/profile' }, { label: 'Orders' }]} />
      <div className="page-head">
        <div>
          <h1 className="page-title">Your orders</h1>
          <p className="page-sub">Track, return or buy things again.</p>
        </div>
        <label className="oh-search">
          <Icon name="search" size={18} />
          <span className="visually-hidden">Search orders</span>
          <input className="input" type="search" placeholder="Search by order ID or product" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      <div className="tabs oh-tabs" role="tablist" aria-label="Filter orders by status">
        {FILTERS.map((f) => (
          <button key={f} type="button" role="tab" className="tab" aria-selected={filter === f} onClick={() => setFilter(f)}>
            {f} <span className="oh-tabs__count">{counts[f]}</span>
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        query.trim() ? (
          <EmptyState icon="search" title={`No orders match “${query.trim()}”`} text="Check the order ID or try a product name instead." />
        ) : orders.length > 0 && emptyFor[filter] ? (
          <EmptyState icon={filter === 'Returned' ? 'returns' : 'package'} title={emptyFor[filter][0]} text={emptyFor[filter][1]} />
        ) : (
          <EmptyState icon="package" title="You haven't placed any orders yet" text="When you buy something, you'll be able to track it here." actionLabel="Start shopping" actionTo="/products" />
        )
      ) : (
        <div className="oh-list">
          {list.map((o) => (
            <article key={o.id} className="oh-card">
              <header className="oh-card__head">
                <dl>
                  <div><dt>Order placed</dt><dd>{formatDate(o.date)}</dd></div>
                  <div><dt>Total</dt><dd>{formatPrice(o.total)}</dd></div>
                  <div><dt>Paid by</dt><dd>{o.payment}</dd></div>
                  <div><dt>Ship to</dt><dd>{o.address}</dd></div>
                </dl>
                <div className="oh-card__id">
                  <span>Order {o.id}</span>
                  <button type="button" className="btn btn--link" onClick={() => invoice(o)}>
                    <Icon name="download" size={15} /> Download invoice
                  </button>
                </div>
              </header>

              <div className="oh-card__body">
                <div className="oh-card__items">
                  <p className="oh-status">
                    <span className={`badge badge--${statusTone[o.status]}`}>{o.status}</span>
                    <span>{statusNote(o)}</span>
                  </p>
                  <ul>
                    {o.items.map((it) => (
                      <li key={`${o.id}-${it.id}-${it.size || ''}-${it.color || ''}`} className="oh-item">
                        <Link to={`/product/${it.id}`} className="oh-item__img" tabIndex={-1} aria-hidden="true">
                          <SmartImage src={it.image} alt="" label={it.name} />
                        </Link>
                        <div className="oh-item__text">
                          <Link to={`/product/${it.id}`} className="oh-item__name">{it.name}</Link>
                          <span className="muted">Qty {it.qty}, {formatPrice(it.price)} each</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="oh-card__actions">
                  {o.status !== 'Cancelled' && (
                    <button type="button" className="btn btn--primary btn--sm" onClick={() => setTracking(tracking === o.id ? null : o.id)} aria-expanded={tracking === o.id} aria-controls={`track-${o.id}`}>
                      <Icon name="truck" size={16} /> {tracking === o.id ? 'Hide tracking' : 'Track order'}
                    </button>
                  )}
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => buyAgain(o)}>
                    <Icon name="returns" size={16} /> Buy it again
                  </button>
                  <Link to="/contact" className="btn btn--ghost btn--sm">
                    <Icon name="help" size={16} /> Get help
                  </Link>
                </div>
              </div>

              {tracking === o.id && (
                <div id={`track-${o.id}`}>
                  <Tracking order={o} />
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
