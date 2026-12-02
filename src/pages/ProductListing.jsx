import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import ProductCard from '../components/ProductCard';
import { categories, discountPct, products } from '../data/products';
import '../styles/listing.css';

const PAGE_SIZE = 12;
const priceBands = [
  { id: 'u1k', label: 'Under ₹1,000', test: (p) => p.price < 1000 },
  { id: '1to5', label: '₹1,000 to ₹5,000', test: (p) => p.price >= 1000 && p.price <= 5000 },
  { id: '5to20', label: '₹5,000 to ₹20,000', test: (p) => p.price > 5000 && p.price <= 20000 },
  { id: 'o20', label: 'Over ₹20,000', test: (p) => p.price > 20000 },
];
const sorters = {
  relevance: null,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating,
  discount: (a, b) => discountPct(b) - discountPct(a),
  popular: (a, b) => b.reviews - a.reviews,
};

export default function ProductListing() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const q = (params.get('q') || '').trim();
  const deals = params.get('deals') === '1';

  const [brands, setBrands] = useState([]);
  const [bands, setBands] = useState([]);
  const [minRating, setMinRating] = useState(0);
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState('relevance');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const scoped = useMemo(() => products.filter((p) => !category || p.category === category), [category]);
  const brandOptions = useMemo(() => [...new Set(scoped.map((p) => p.brand))].sort(), [scoped]);

  const results = useMemo(() => {
    const needle = q.toLowerCase();
    let list = scoped.filter((p) => {
      if (needle && !`${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(needle)) return false;
      if (deals && discountPct(p) < 25) return false;
      if (brands.length && !brands.includes(p.brand)) return false;
      if (bands.length && !bands.some((id) => priceBands.find((b) => b.id === id).test(p))) return false;
      if (minRating && p.rating < minRating) return false;
      if (inStock && p.stock === 0) return false;
      return true;
    });
    if (sorters[sort]) list = [...list].sort(sorters[sort]);
    return list;
  }, [scoped, q, deals, brands, bands, minRating, inStock, sort]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const pageItems = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [category, q, deals, brands, bands, minRating, inStock, sort]);

  useEffect(() => {
    setBrands([]);
  }, [category]);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 380);
    return () => clearTimeout(t);
  }, [category, q, deals, brands, bands, minRating, inStock, sort, page]);

  const goTo = (n) => {
    setPage(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggle = (list, setList, v) => setList(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const setCategory = (slug) => {
    const next = new URLSearchParams(params);
    if (slug) next.set('category', slug);
    else next.delete('category');
    setParams(next);
  };

  const clearAll = () => {
    setBrands([]);
    setBands([]);
    setMinRating(0);
    setInStock(false);
    setParams(new URLSearchParams());
  };

  const catName = categories.find((c) => c.slug === category)?.name;
  const title = q ? `Results for “${q}”` : deals ? "Today's deals" : catName || 'All products';
  const activeCount = brands.length + bands.length + (minRating ? 1 : 0) + (inStock ? 1 : 0);
  const from = results.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(page * PAGE_SIZE, results.length);

  return (
    <div className="container page">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Products', to: '/products' }, ...(catName ? [{ label: catName }] : [])]} />
      <div className="page-head">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-sub">
            {results.length} {results.length === 1 ? 'product' : 'products'}
            {deals && ' with 25% off or more'}
          </p>
        </div>
      </div>

      <div className="listing">
        <aside className={`filters ${showFilters ? 'is-open' : ''}`} aria-label="Filters">
          <div className="filters__head">
            <h2>Filters</h2>
            {(activeCount > 0 || category || q || deals) && (
              <button type="button" className="btn btn--link" onClick={clearAll}>Clear all</button>
            )}
          </div>

          <fieldset className="filter-group">
            <legend>Category</legend>
            <button type="button" className={`filter-cat ${!category ? 'is-active' : ''}`} onClick={() => setCategory('')}>All categories</button>
            {categories.map((c) => (
              <button key={c.slug} type="button" className={`filter-cat ${category === c.slug ? 'is-active' : ''}`} onClick={() => setCategory(c.slug)}>
                {c.name}
                <span>{products.filter((p) => p.category === c.slug).length}</span>
              </button>
            ))}
          </fieldset>

          <fieldset className="filter-group">
            <legend>Price</legend>
            {priceBands.map((b) => (
              <label key={b.id} className="check">
                <input type="checkbox" checked={bands.includes(b.id)} onChange={() => toggle(bands, setBands, b.id)} />
                {b.label}
              </label>
            ))}
          </fieldset>

          <fieldset className="filter-group">
            <legend>Brand</legend>
            <div className="filter-brands">
              {brandOptions.map((b) => (
                <label key={b} className="check">
                  <input type="checkbox" checked={brands.includes(b)} onChange={() => toggle(brands, setBrands, b)} />
                  {b}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="filter-group">
            <legend>Customer rating</legend>
            {[4.5, 4, 3].map((r) => (
              <label key={r} className="check">
                <input type="radio" name="rating" checked={minRating === r} onChange={() => setMinRating(r)} />
                {r} stars and above
              </label>
            ))}
            {minRating > 0 && (
              <button type="button" className="btn btn--link filter-reset" onClick={() => setMinRating(0)}>Any rating</button>
            )}
          </fieldset>

          <fieldset className="filter-group">
            <legend>Availability</legend>
            <label className="check">
              <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} />
              Hide out-of-stock items
            </label>
          </fieldset>
        </aside>

        <section className="results" aria-live="polite">
          <div className="results__bar">
            <button type="button" className="btn btn--ghost btn--sm filters-toggle" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
              <Icon name="filter" size={16} /> Filters{activeCount ? ` (${activeCount})` : ''}
            </button>
            <p className="results__count">
              {results.length ? `Showing ${from}–${to} of ${results.length}` : 'No results'}
            </p>
            <label className="sort">
              <span>Sort by</span>
              <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="relevance">Relevance</option>
                <option value="popular">Most popular</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="rating">Customer rating</option>
                <option value="discount">Biggest discount</option>
              </select>
            </label>
          </div>

          {loading ? (
            <div className="product-grid">
              {Array.from({ length: Math.min(6, pageItems.length || 6) }).map((_, i) => (
                <div key={i} className="pcard-skel">
                  <div className="skel" style={{ aspectRatio: '1' }} />
                  <div className="skel" style={{ height: 14, width: '40%' }} />
                  <div className="skel" style={{ height: 16, width: '90%' }} />
                  <div className="skel" style={{ height: 22, width: '50%' }} />
                </div>
              ))}
            </div>
          ) : results.length === 0 ? (
            <EmptyState icon="search" title="No products match these filters" text="Try removing a filter or searching for something broader, like “shoes” or “headphones”." actionLabel="See all products" actionTo="/products" />
          ) : (
            <div className="product-grid">
              {pageItems.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav className="pagination" aria-label="Pagination">
              <button type="button" className="pagination__btn" disabled={page === 1} onClick={() => goTo(page - 1)}>
                <Icon name="chevronLeft" size={16} /> Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" className={`pagination__num ${n === page ? 'is-active' : ''}`} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`} onClick={() => goTo(n)}>
                  {n}
                </button>
              ))}
              <button type="button" className="pagination__btn" disabled={page === totalPages} onClick={() => goTo(Math.min(page + 1, totalPages))}>
                Next <Icon name="chevronRight" size={16} />
              </button>
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
