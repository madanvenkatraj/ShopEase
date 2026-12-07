import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import Header from './components/Header';
import Footer from './components/Footer';
import MobileTabBar from './components/MobileTabBar';
import Toasts from './components/Toasts';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Profile from './pages/Profile';
import ProductListing from './pages/ProductListing';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Payment from './pages/Payment';
import OrderHistory from './pages/OrderHistory';
import Wishlist from './pages/Wishlist';
import Contact from './pages/Contact';
import AdminDashboard from './pages/AdminDashboard';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';

export const ACCENTS = {
  peacock: { name: 'Peacock', value: '#0B5D63', deep: '#07454A', soft: '#DCEBEA' },
  indigo: { name: 'Indigo', value: '#3A3FB8', deep: '#2A2E8C', soft: '#E1E2F7' },
  rose: { name: 'Rose', value: '#B0234F', deep: '#86193B', soft: '#F7DDE5' },
  forest: { name: 'Forest', value: '#2F6B2F', deep: '#214D21', soft: '#DFEDDC' },
};

function Shell() {
  const { pathname } = useLocation();
  const { prefs } = useStore();
  const isAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    const a = ACCENTS[prefs.accent] || ACCENTS.peacock;
    const root = document.documentElement.style;
    root.setProperty('--peacock', a.value);
    root.setProperty('--peacock-deep', a.deep);
    root.setProperty('--peacock-soft', a.soft);
  }, [prefs.accent]);

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <ScrollToTop />
      {!isAdmin && <Header />}
      <main id="main" className={isAdmin ? 'main main--admin' : 'main'}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/products" element={<ProductListing />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/payment" element={<Payment />} />
          <Route path="/orders" element={<OrderHistory />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!isAdmin && <Footer />}
      {!isAdmin && <MobileTabBar />}
      <Toasts />
    </>
  );
}

// The live preview is served under /api/workspace/preview/<id>/. The router must
// treat that prefix as the app root, otherwise "/" matches no route and NotFound
// is shown. Production (Vercel) is served from the domain root, so no basename there.
const PREVIEW_PREFIX = /^\/api\/workspace\/preview\/[^/]+/;
const routerBasename = typeof window !== 'undefined' ? (window.location.pathname.match(PREVIEW_PREFIX)?.[0] ?? undefined) : undefined;

export default function App() {
  return (
    <BrowserRouter basename={routerBasename}>
      <StoreProvider>
        <Shell />
      </StoreProvider>
    </BrowserRouter>
  );
}
