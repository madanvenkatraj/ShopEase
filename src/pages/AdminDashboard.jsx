import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { Logo } from '../components/Header';
import SmartImage from '../components/SmartImage';
import { adminOrders, categoryShare, customers, monthlyRevenue } from '../data/seed';
import { categories, products } from '../data/products';
import { formatDate, formatPrice } from '../utils/format';
import '../styles/admin.css';

const tone = { Delivered: 'success', Shipped: 'info', Processing: 'warning', Pending: 'neutral', Cancelled: 'danger' };

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
const PER_PAGE = 10;

const kpis = [
  { label: 'Revenue this month', value: '₹48.9L', delta: '+14.2%', up: true, icon: 'chart' },
  { label: 'Orders', value: '1,284', delta: '+8.1%', up: true, icon: 'package' },
  { label: 'New customers', value: '342', delta: '+3.4%', up: true, icon: 'users' },
  { label: 'Average order value', value: '₹3,812', delta: '−1.2%', up: false, icon: 'tag' },
];

function RevenueChart() {
  const max = Math.max(...monthlyRevenue.map((m) => m.value));
  const W = 720;
  const H = 260;
  const pad = { l: 40, r: 10, t: 16, b: 34 };
  const col = (W - pad.l - pad.r) / monthlyRevenue.length;
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / 50);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="rev-chart" role="img" aria-label="Monthly revenue in lakh rupees for 2026">
      {[0, 10, 20, 30, 40, 50].map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="rev-chart__grid" />
          <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="rev-chart__axis">{t}</text>
        </g>
      ))}
      {monthlyRevenue.map((m, i) => {
        const x = pad.l + i * col + col * 0.2;
        const w = col * 0.6;
        return (
          <g key={m.month}>
            <rect x={x} y={y(m.value)} width={w} height={y(0) - y(m.value)} rx="4" className={m.value === max ? 'rev-chart__bar is-max' : 'rev-chart__bar'}>
              <title>{`${m.month}: ₹${m.value}L`}</title>
            </rect>
            <text x={x + w / 2} y={H - 10} textAnchor="middle" className="rev-chart__label">{m.month.slice(0, 3)}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Donut() {
  const total = categoryShare.reduce((s, c) => s + c.value, 0);
  const r = 70;
  const C = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 200 200" className="donut__svg" role="img" aria-label="Sales share by category">
        {categoryShare.map((c) => {
          const len = (c.value / total) * C;
          const el = <circle key={c.name} cx="100" cy="100" r={r} fill="none" stroke={c.color} strokeWidth="26" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform="rotate(-90 100 100)" />;
          offset += len;
          return el;
        })}
        <text x="100" y="96" textAnchor="middle" className="donut__big">₹48.9L</text>
        <text x="100" y="118" textAnchor="middle" className="donut__small">this month</text>
      </svg>
      <ul className="donut__legend">
        {categoryShare.map((c) => (
          <li key={c.name}><span style={{ background: c.color }} /> {c.name} <strong>{c.value}%</strong></li>
        ))}
      </ul>
    </div>
  );
}

function StatusBadge({ status }) {
  return <span className={`badge badge--${tone[status]}`}>{status}</span>;
}

function OrdersTable({ compact = false }) {
  const [sort, setSort] = useState({ key: 'id', dir: 'desc' });
  const [status, setStatus] = useState('All');
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const list = adminOrders.filter((o) => status === 'All' || o.status === status);
    const dir = sort.dir === 'asc' ? 1 : -1;
    const by = {
      id: (a, b) => a.id.localeCompare(b.id),
      customer: (a, b) => a.customer.localeCompare(b.customer),
      date: (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
      amount: (a, b) => a.amount - b.amount,
    }[sort.key];
    return by ? [...list].sort((a, b) => by(a, b) * dir) : list;
  }, [sort, status]);

  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const shown = compact ? rows.slice(0, 6) : rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const head = (key, label, cls = '') => (
    <th className={cls} aria-sort={sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="th-sort" onClick={() => { setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' })); setPage(1); }}>
        {label}
        <Icon name="chevronDown" size={14} className={sort.key === key ? `th-sort__icon is-${sort.dir}` : 'th-sort__icon is-idle'} />
      </button>
    </th>
  );

  return (
    <>
      {!compact && (
        <div className="admin-toolbar">
          <label className="admin-filter">
            Status
            <select className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              {['All', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <p className="muted">{rows.length} orders</p>
        </div>
      )}
      <div className="admin-table">
        <table className="table">
          <thead>
            <tr>
              {compact ? <th>Order</th> : head('id', 'Order')}
              {compact ? <th>Customer</th> : head('customer', 'Customer')}
              <th>Product</th>
              {compact ? <th>Date</th> : head('date', 'Date')}
              {compact ? <th className="num">Amount</th> : head('amount', 'Amount', 'num')}
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((o) => (
              <tr key={o.id}>
                <td className="mono">{o.id}</td>
                <td>{o.customer}</td>
                <td className="admin-table__product">{o.product}</td>
                <td>{formatDate(o.date)}</td>
                <td className="num">{formatPrice(o.amount)}</td>
                <td><StatusBadge status={o.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!compact && (
        <div className="admin-pager">
          <p className="muted">
            Showing {rows.length ? (page - 1) * PER_PAGE + 1 : 0}–{Math.min(page * PER_PAGE, rows.length)} of {rows.length}
          </p>
          <div className="admin-pager__btns">
            <button type="button" className="btn btn--ghost btn--sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <span>Page {page} of {pages}</span>
            <button type="button" className="btn btn--ghost btn--sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        </div>
      )}
    </>
  );
}

function ProductsTable() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const rows = products.filter((p) => (!cat || p.category === cat) && `${p.name} ${p.brand}`.toLowerCase().includes(q.trim().toLowerCase()));
  const clear = () => {
    setQ('');
    setCat('');
  };
  return (
    <>
      <div className="admin-toolbar">
        <label className="admin-search">
          <Icon name="search" size={16} />
          <span className="visually-hidden">Search products</span>
          <input className="input" placeholder="Search by name or brand" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="input admin-select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div className="admin-table">
        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th className="num">Price</th>
              <th className="num">Stock</th>
              <th className="num">Rating</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr className="admin-empty">
                <td colSpan={5}>
                  <p>
                    <strong>No products match your search</strong>
                    <span className="muted">Check the spelling or try a brand name instead.</span>
                  </p>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>Clear search</button>
                </td>
              </tr>
            )}
            {rows.map((p) => (
              <tr key={p.id}>
                <td>
                  <span className="admin-prod">
                    <SmartImage src={p.thumb} alt="" label={p.name} />
                    <span>{p.name}</span>
                  </span>
                </td>
                <td>{categories.find((c) => c.slug === p.category)?.name}</td>
                <td className="num">{formatPrice(p.price)}</td>
                <td className="num">
                  {p.stock === 0 ? <span className="badge badge--danger">Out of stock</span> : p.stock <= 10 ? <span className="badge badge--warning">{p.stock} left</span> : p.stock}
                </td>
                <td className="num">{p.rating.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function CustomersTable() {
  return (
    <div className="admin-table">
      <table className="table customers-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Email</th>
            <th>City</th>
            <th className="num">Orders</th>
            <th className="num">Total spent</th>
            <th>Joined</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((c) => (
            <tr key={c.id}>
              <td>
                <span className="admin-cust">
                  <span className="admin-cust__avatar">{c.name.split(' ').map((w) => w[0]).join('')}</span>
                  {c.name}
                </span>
              </td>
              <td className="customers-table__email" title={c.email}>{c.email}</td>
              <td>{c.city}</td>
              <td className="num">{c.orders}</td>
              <td className="num">{formatPrice(c.spent)}</td>
              <td>{c.joined}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const views = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'orders', label: 'Orders', icon: 'package' },
  { id: 'products', label: 'Products', icon: 'bag' },
  { id: 'customers', label: 'Customers', icon: 'users' },
];

export default function AdminDashboard() {
  const [view, setView] = useState('overview');
  const current = views.find((v) => v.id === view);

  return (
    <div className="admin">
      <aside className="admin-side">
        <Logo />
        <p className="admin-side__label">Seller Central</p>
        <nav aria-label="Admin">
          {views.map((v) => (
            <button key={v.id} type="button" className={`admin-nav ${view === v.id ? 'is-active' : ''}`} onClick={() => setView(v.id)} aria-current={view === v.id ? 'page' : undefined}>
              <Icon name={v.icon} size={18} /> {v.label}
            </button>
          ))}
        </nav>
        <Link to="/" className="admin-side__back"><Icon name="arrowLeft" size={16} /> Back to store</Link>
      </aside>

      <div className="admin-main">
        <header className="admin-top">
          <div>
            <h1>{view === 'overview' ? `${greeting()}, Kavya` : current.label}</h1>
            <p className="muted">{view === 'overview' ? "Here's how ShopEase is doing this month." : `Manage ${current.label.toLowerCase()} across all categories.`}</p>
          </div>
          <div className="admin-top__user">
            <span className="admin-cust__avatar admin-cust__avatar--lg">KR</span>
            <span>
              <strong>Kavya Rao</strong>
              <small className="muted">Store admin</small>
            </span>
          </div>
        </header>

        {view === 'overview' && (
          <>
            <div className="kpis">
              {kpis.map((k) => (
                <div key={k.label} className="kpi">
                  <span className="kpi__icon"><Icon name={k.icon} size={20} /></span>
                  <p className="kpi__label">{k.label}</p>
                  <p className="kpi__value">{k.value}</p>
                  <p className={`kpi__delta ${k.up ? 'is-up' : 'is-down'}`}>{k.delta} vs last month</p>
                </div>
              ))}
            </div>
            <div className="admin-charts">
              <section className="card">
                <div className="card-head">
                  <h2 className="card__title">Revenue by month</h2>
                  <span className="muted">₹ lakh, 2026</span>
                </div>
                <RevenueChart />
              </section>
              <section className="card">
                <h2 className="card__title">Sales by category</h2>
                <Donut />
              </section>
            </div>
            <section className="card">
              <div className="card-head">
                <h2 className="card__title">Recent orders</h2>
                <button type="button" className="btn btn--link" onClick={() => setView('orders')}>View all orders</button>
              </div>
              <OrdersTable compact />
            </section>
          </>
        )}

        {view === 'orders' && (
          <section className="card"><OrdersTable /></section>
        )}
        {view === 'products' && (
          <section className="card"><ProductsTable /></section>
        )}
        {view === 'customers' && (
          <section className="card"><CustomersTable /></section>
        )}
      </div>
    </div>
  );
}
