import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getProduct } from '../data/products';
import { demoUser, seedAddresses, seedCart, seedOrders, seedWishlist } from '../data/seed';
import { friendlyError, getSupabase, supabaseEnabled } from '../lib/supabase';
import { daysFromToday, formatPrice, isoToDate, monthYear, toISODate } from '../utils/format';

const StoreContext = createContext(null);

// v2: fixed data shapes (order ETAs, consistent totals). Old v1 data from the
// buggy build is ignored so nobody starts with negative quantities.
const STORAGE_KEY = 'shopease-state-v2';
const GUEST_KEY = 'shopease-cache-v2';
const REMEMBER_KEY = 'shopease-remember';
const SESSION_COOKIE = 'shopease_session';

export const backend = supabaseEnabled ? 'supabase' : 'demo';
export const MAX_QTY = 10;

export const COUPONS = {
  SHOP10: { code: 'SHOP10', type: 'percent', value: 10, label: '10% off your order' },
  FLAT500: { code: 'FLAT500', type: 'flat', value: 500, min: 3000, label: '₹500 off on orders above ₹3,000' },
};

export const DELIVERY_SPEEDS = {
  standard: { days: 4, fee: 0 },
  express: { days: 2, fee: 99 },
  sameday: { days: 0, fee: 149 },
};

// Same-day orders placed after 1 PM go out the next day.
export const SAME_DAY_CUTOFF_HOUR = 13;
export const sameDayDays = (now = new Date()) => (now.getHours() < SAME_DAY_CUTOFF_HOUR ? 0 : 1);
const speedDays = (speed) => (speed === 'sameday' ? sameDayDays() : DELIVERY_SPEEDS[speed].days);

const defaultPrefs = {
  accent: 'peacock',
  language: 'English',
  currency: 'INR',
  email: true,
  sms: false,
  push: true,
  offers: true,
  twoFactor: false,
  privacy: { reviews: true, personalised: true, partners: false },
  othersSignedOut: false,
};

const demoState = () => ({
  user: demoUser,
  cart: seedCart,
  wishlist: seedWishlist,
  orders: seedOrders,
  addresses: seedAddresses,
  coupon: null,
  checkout: null,
  prefs: { ...defaultPrefs },
});

const guestState = (keep = {}) => ({
  user: null,
  cart: [],
  wishlist: [],
  orders: [],
  addresses: [],
  coupon: null,
  checkout: null,
  prefs: { ...defaultPrefs },
  ...keep,
});

const clampQty = (q) => Math.min(MAX_QTY, Math.max(1, Math.round(Number(q) || 1)));
const sameLine = (a, b) => Number(a.id) === Number(b.id) && (a.size || undefined) === (b.size || undefined) && (a.color || undefined) === (b.color || undefined);

const sanitizeCart = (cart) => {
  if (!Array.isArray(cart)) return [];
  const out = [];
  cart.forEach((l) => {
    const p = l && getProduct(l.id);
    if (!p || p.stock === 0) return;
    const line = { id: p.id, qty: clampQty(l.qty), size: l.size || undefined, color: l.color || undefined };
    const dup = out.find((x) => sameLine(x, line));
    if (dup) dup.qty = clampQty(dup.qty + line.qty);
    else out.push(line);
  });
  return out;
};

const sanitizeIds = (list) => (Array.isArray(list) ? [...new Set(list.map(Number).filter((id) => getProduct(id)))] : []);

const sanitize = (saved, base) => ({
  ...base,
  ...saved,
  cart: sanitizeCart(saved.cart ?? base.cart),
  wishlist: sanitizeIds(saved.wishlist ?? base.wishlist),
  orders: Array.isArray(saved.orders) ? saved.orders : base.orders,
  addresses: Array.isArray(saved.addresses) ? saved.addresses : base.addresses,
  prefs: { ...defaultPrefs, ...(saved.prefs || {}) },
  coupon: saved.coupon && COUPONS[saved.coupon] ? saved.coupon : null,
});

// "Keep me signed in" unticked: the sign-in only lasts until the browser is
// closed. A session cookie (no expiry) is shared by all tabs and cleared by
// the browser when it closes.
const hasSessionCookie = () => document.cookie.split('; ').some((c) => c.startsWith(`${SESSION_COOKIE}=`));
const setSessionCookie = (on) => {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = on
    ? `${SESSION_COOKIE}=1; path=/; SameSite=Lax${secure}`
    : `${SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax${secure}`;
};

const sessionExpired = () => {
  try {
    return localStorage.getItem(REMEMBER_KEY) === '0' && !hasSessionCookie();
  } catch {
    return false;
  }
};

const rememberSignIn = (remember) => {
  try {
    localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0');
    setSessionCookie(!remember);
  } catch {
    /* storage unavailable */
  }
};

const forgetSignInChoice = () => {
  try {
    localStorage.removeItem(REMEMBER_KEY);
    setSessionCookie(false);
  } catch {
    /* storage unavailable */
  }
};

// Which account the cached cart belongs to (null = a guest cart that should be
// merged into the account at sign-in; an account id = server data wins).
let initialCacheOwner = null;

const load = () => {
  if (supabaseEnabled) {
    // Account data lives in Supabase; only the cart, wishlist and the
    // in-progress checkout are cached in this browser.
    try {
      const raw = localStorage.getItem(GUEST_KEY);
      if (!raw) return guestState();
      const { cart, wishlist, coupon, checkout, prefs, owner } = JSON.parse(raw);
      initialCacheOwner = owner || null;
      return sanitize({ cart, wishlist, coupon, checkout, prefs }, guestState());
    } catch {
      return guestState();
    }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const state = raw ? sanitize(JSON.parse(raw), demoState()) : demoState();
    return sessionExpired() ? { ...state, user: null } : state;
  } catch {
    return demoState();
  }
};

// Supabase row -> UI shapes
const toUser = (row, authUser) => ({
  id: authUser.id,
  name: row?.full_name || authUser.user_metadata?.full_name || authUser.email.split('@')[0],
  email: authUser.email,
  phone: row?.phone || authUser.user_metadata?.phone || '',
  dob: row?.dob || '',
  gender: row?.gender || 'Prefer not to say',
  bio: row?.bio || '',
  memberSince: monthYear(row?.created_at || authUser.created_at),
  rewardPoints: row?.reward_points ?? 100,
});

const toOrder = (row) => ({
  id: row.order_number,
  date: row.placed_on,
  status: row.status,
  payment: row.payment,
  total: row.total,
  items: row.items || [],
  address: row.address,
  ...(row.eta ? { eta: row.eta } : {}),
});

const profilePayload = (s) => ({
  full_name: s.user.name,
  phone: s.user.phone || '',
  dob: s.user.dob || null,
  gender: s.user.gender || null,
  bio: s.user.bio || '',
  cart: s.cart,
  wishlist: s.wishlist,
  addresses: s.addresses,
  prefs: s.prefs,
});

const mergeCarts = (server, local) => {
  const out = sanitizeCart(server);
  sanitizeCart(local).forEach((l) => {
    if (!out.some((x) => sameLine(x, l))) out.push(l);
  });
  return out;
};

export function StoreProvider({ children }) {
  const [state, setState] = useState(load);
  const [toasts, setToasts] = useState([]);
  const [authReady, setAuthReady] = useState(!supabaseEnabled);
  const [recovery, setRecovery] = useState(false);
  const toastId = useRef(0);
  const stateRef = useRef(state);
  const accountRef = useRef(null); // Supabase user id whose data is loaded
  const loadingRef = useRef(null); // { id, promise }
  const syncedRef = useRef('');
  const cacheOwnerRef = useRef(initialCacheOwner);

  stateRef.current = state;

  // Persist to this browser
  useEffect(() => {
    try {
      if (supabaseEnabled) {
        if (!authReady) return;
        const { cart, wishlist, coupon, checkout, prefs } = state;
        localStorage.setItem(GUEST_KEY, JSON.stringify({ owner: cacheOwnerRef.current, cart, wishlist, coupon, checkout, prefs }));
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      /* storage full or unavailable */
    }
  }, [state, authReady]);

  const update = useCallback((patch) => setState((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) })), []);

  const notify = useCallback((message, type = 'success') => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);
  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  /* ---------- Supabase account loading and syncing ---------- */

  const loadAccount = useCallback(async (authUser, extra = {}) => {
    if (accountRef.current === authUser.id) return true;
    if (loadingRef.current?.id === authUser.id) return loadingRef.current.promise;

    const promise = (async () => {
      const sb = await getSupabase();
      let { data: row, error } = await sb.from('profiles').select('*').eq('id', authUser.id).maybeSingle();
      if (!error && !row) {
        // Profile row is normally created by the database trigger; create it if missing.
        const insert = {
          id: authUser.id,
          email: authUser.email,
          full_name: extra.name || authUser.user_metadata?.full_name || '',
          phone: extra.phone || authUser.user_metadata?.phone || '',
        };
        const res = await sb.from('profiles').insert(insert).select('*').maybeSingle();
        if (res.error && res.error.code !== '23505') error = res.error;
        row = res.data || insert;
      }
      if (error) throw error;
      const { data: orderRows, error: ordersError } = await sb.from('orders').select('*').eq('user_id', authUser.id).order('created_at', { ascending: false });
      if (ordersError) throw ordersError;

      const guest = stateRef.current;
      // A guest cart is added to the account; a cached copy of this account's own
      // cart is replaced by the server copy (it may have changed on another device).
      const mergeLocal = cacheOwnerRef.current !== authUser.id;
      const next = {
        user: toUser(row, authUser),
        cart: mergeLocal ? mergeCarts(row.cart, guest.cart) : sanitizeCart(row.cart),
        wishlist: sanitizeIds([...(row.wishlist || []), ...(mergeLocal ? guest.wishlist : [])]),
        addresses: Array.isArray(row.addresses) ? row.addresses : [],
        prefs: { ...defaultPrefs, ...(row.prefs || {}) },
        orders: (orderRows || []).map(toOrder),
      };
      syncedRef.current = JSON.stringify(profilePayload({ ...guest, ...next, cart: sanitizeCart(row.cart), wishlist: sanitizeIds(row.wishlist) }));
      accountRef.current = authUser.id;
      cacheOwnerRef.current = authUser.id;
      setState((s) => ({ ...s, ...next }));
      return true;
    })();

    loadingRef.current = { id: authUser.id, promise };
    try {
      return await promise;
    } catch (err) {
      console.error('[ShopEase] Could not load your account from Supabase:', err);
      notify("We couldn't load your account. Check your connection and refresh.", 'error');
      return false;
    } finally {
      if (loadingRef.current?.promise === promise) loadingRef.current = null;
    }
  }, [notify]);

  const resetToGuest = useCallback(() => {
    accountRef.current = null;
    cacheOwnerRef.current = null;
    syncedRef.current = '';
    setState((s) => guestState({ prefs: s.prefs }));
  }, []);

  useEffect(() => {
    if (!supabaseEnabled) return undefined;
    let active = true;
    let unsubscribe = () => {};

    getSupabase().then(async (sb) => {
      if (!active) return;
      const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') setRecovery(true);
        if (event === 'SIGNED_OUT') {
          resetToGuest();
          return;
        }
        if (session?.user && (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'PASSWORD_RECOVERY')) {
          // Defer: calling Supabase inside this callback can deadlock the client.
          setTimeout(() => loadAccount(session.user), 0);
        }
      });
      unsubscribe = () => sub.subscription.unsubscribe();

      const { data } = await sb.auth.getSession();
      let session = data.session;
      if (session && sessionExpired()) {
        await sb.auth.signOut({ scope: 'local' });
        session = null;
      }
      if (session?.user) await loadAccount(session.user);
      if (active) setAuthReady(true);
    }).catch((err) => {
      console.error('[ShopEase] Supabase failed to start:', err);
      if (active) setAuthReady(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadAccount, resetToGuest]);

  // Save cart, wishlist, addresses, preferences and profile edits to Supabase.
  useEffect(() => {
    if (!supabaseEnabled || !state.user?.id || accountRef.current !== state.user.id) return undefined;
    const payload = profilePayload(state);
    const snapshot = JSON.stringify(payload);
    if (snapshot === syncedRef.current) return undefined;
    const userId = state.user.id;
    const t = setTimeout(async () => {
      const sb = await getSupabase();
      const { error } = await sb.from('profiles').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', userId);
      if (error) console.warn('[ShopEase] Could not save your account:', error.message);
      else syncedRef.current = snapshot;
    }, 600);
    return () => clearTimeout(t);
  }, [state]);

  /* ---------- Cart and wishlist ---------- */

  const addToCart = useCallback((id, opts = {}) => {
    const product = getProduct(id);
    if (!product || product.stock === 0) return false;
    const qty = clampQty(opts.qty || 1);
    update((s) => {
      const line = { id: product.id, qty, size: opts.size, color: opts.color };
      const exists = s.cart.find((l) => sameLine(l, line));
      return {
        cart: exists
          ? s.cart.map((l) => (sameLine(l, line) ? { ...l, qty: clampQty(l.qty + qty) } : l))
          : [...s.cart, line],
      };
    });
    return true;
  }, [update]);

  // QA-058: quantities never drop below 1 (or above the per-item limit)
  const setQty = useCallback((index, qty) => update((s) => ({ cart: s.cart.map((l, i) => (i === index ? { ...l, qty: clampQty(qty) } : l)) })), [update]);
  const removeLine = useCallback((index) => update((s) => ({ cart: s.cart.filter((_, i) => i !== index) })), [update]);
  const clearCart = useCallback(() => update({ cart: [], coupon: null }), [update]);

  const isWishlisted = useCallback((id) => state.wishlist.includes(Number(id)), [state.wishlist]);
  const addToWishlist = useCallback((id) => update((s) => ({ wishlist: s.wishlist.includes(Number(id)) ? s.wishlist : [...s.wishlist, Number(id)] })), [update]);
  const removeFromWishlist = useCallback((id) => update((s) => ({ wishlist: s.wishlist.filter((x) => x !== Number(id)) })), [update]);
  const toggleWishlist = useCallback((id) => {
    const had = stateRef.current.wishlist.includes(Number(id));
    if (had) removeFromWishlist(id);
    else addToWishlist(id);
    return !had;
  }, [addToWishlist, removeFromWishlist]);

  const cartLines = useMemo(
    () => state.cart.map((l) => ({ ...l, product: getProduct(l.id) })).filter((l) => l.product),
    [state.cart],
  );

  const totals = useMemo(() => {
    const subtotal = cartLines.reduce((s, l) => s + l.product.price * l.qty, 0);
    const mrpTotal = cartLines.reduce((s, l) => s + l.product.mrp * l.qty, 0);
    let couponDiscount = 0;
    let couponNote = '';
    const c = state.coupon && COUPONS[state.coupon];
    if (c) {
      if (c.type === 'percent') couponDiscount = Math.round((subtotal * c.value) / 100);
      else if (subtotal >= (c.min || 0)) couponDiscount = c.value;
      else couponNote = `Add ${formatPrice(c.min - subtotal)} more to use ${c.code}`;
    }
    const shipping = subtotal === 0 || subtotal >= 499 ? 0 : 49;
    const total = Math.max(0, subtotal - couponDiscount);
    const count = cartLines.reduce((s, l) => s + l.qty, 0);
    return { subtotal, mrpTotal, savings: mrpTotal - subtotal, couponDiscount, couponNote, shipping, total, count };
  }, [cartLines, state.coupon]);

  /* ---------- Orders ---------- */

  const placeOrder = useCallback(async (payment) => {
    const s = stateRef.current;
    const checkout = s.checkout || {};
    const speed = DELIVERY_SPEEDS[checkout.speed] ? checkout.speed : 'standard';
    let eta = daysFromToday(speedDays(speed));
    if (checkout.date) {
      const preferred = toISODate(new Date(checkout.date));
      if (preferred > eta) eta = preferred;
    }
    let id;
    do {
      id = `SE-${Math.floor(270600 + Math.random() * 9000)}`;
    } while (s.orders.some((o) => o.id === id));
    const addr = checkout.address;
    const order = {
      id,
      date: daysFromToday(0),
      status: 'Processing',
      payment,
      speed,
      eta,
      total: totals.total + (checkout.deliveryFee || 0),
      items: cartLines.map((l) => ({ id: l.id, name: l.product.name, price: l.product.price, qty: l.qty, image: l.product.thumb, size: l.size, color: l.color })),
      address: addr ? `${addr.label || 'Home'}, ${addr.city} ${addr.pincode}` : 'Home, Bengaluru 560087',
    };

    if (supabaseEnabled) {
      if (!s.user?.id) return { ok: false, error: 'Sign in to place your order.' };
      const sb = await getSupabase();
      const { error } = await sb.from('orders').insert({
        order_number: order.id,
        user_id: s.user.id,
        placed_on: order.date,
        status: order.status,
        payment: order.payment,
        total: order.total,
        items: order.items,
        address: order.address,
        eta: order.eta,
      });
      if (error) {
        console.error('[ShopEase] Order insert failed:', error);
        return { ok: false, error: friendlyError(error, "We couldn't place your order. Please try again.") };
      }
    }

    update((st) => ({ orders: [order, ...st.orders], cart: [], coupon: null, checkout: null }));
    return { ok: true, order };
  }, [cartLines, totals.total, update]);

  /* ---------- Accounts ---------- */

  const signIn = useCallback(async ({ email, password, remember = true }) => {
    const cleanEmail = email.trim();
    if (supabaseEnabled) {
      const sb = await getSupabase();
      const { data, error } = await sb.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) return { ok: false, error: friendlyError(error) };
      rememberSignIn(remember);
      await loadAccount(data.user);
      return { ok: true, name: stateRef.current.user?.name };
    }
    const local = cleanEmail.split('@')[0].replace(/[._-]+/g, ' ');
    const name = cleanEmail.toLowerCase() === demoUser.email ? demoUser.name : local.replace(/\b\w/g, (c) => c.toUpperCase());
    rememberSignIn(remember);
    update({ user: { ...demoUser, name, email: cleanEmail } });
    return { ok: true, name };
  }, [loadAccount, update]);

  const signUp = useCallback(async ({ name, email, phone, password, offers }) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (supabaseEnabled) {
      const sb = await getSupabase();
      const { data, error } = await sb.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { full_name: cleanName, phone, offers }, emailRedirectTo: `${window.location.origin}/` },
      });
      if (error) return { ok: false, error: friendlyError(error) };
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return { ok: false, error: 'An account with this email already exists. Sign in instead.' };
      }
      if (!data.session) return { ok: true, needsConfirmation: true };
      rememberSignIn(true);
      await loadAccount(data.user, { name: cleanName, phone });
      return { ok: true };
    }
    rememberSignIn(true);
    update({
      user: { ...demoUser, name: cleanName, email: cleanEmail, phone, memberSince: monthYear(), rewardPoints: 100 },
      prefs: { ...stateRef.current.prefs, offers },
    });
    return { ok: true };
  }, [loadAccount, update]);

  const logout = useCallback(async () => {
    forgetSignInChoice();
    if (supabaseEnabled) {
      const sb = await getSupabase();
      await sb.auth.signOut({ scope: 'local' });
      resetToGuest();
      return;
    }
    update({ user: null });
  }, [resetToGuest, update]);

  const requestPasswordReset = useCallback(async (email) => {
    if (!supabaseEnabled) return { ok: true };
    const sb = await getSupabase();
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/forgot-password` });
    return error ? { ok: false, error: friendlyError(error) } : { ok: true };
  }, []);

  const verifyResetCode = useCallback(async (email, code) => {
    if (!supabaseEnabled) return { ok: true };
    const sb = await getSupabase();
    const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: code, type: 'recovery' });
    return error ? { ok: false, error: friendlyError(error) } : { ok: true };
  }, []);

  const setNewPassword = useCallback(async (password) => {
    if (!supabaseEnabled) return { ok: true };
    const sb = await getSupabase();
    const { error } = await sb.auth.updateUser({ password });
    if (error) return { ok: false, error: friendlyError(error) };
    setRecovery(false);
    // Match the on-screen promise: sign out so the new password is used next time.
    await sb.auth.signOut({ scope: 'global' });
    resetToGuest();
    return { ok: true };
  }, [resetToGuest]);

  const changePassword = useCallback(async (current, next) => {
    if (!supabaseEnabled) return { ok: true };
    const sb = await getSupabase();
    const email = stateRef.current.user?.email;
    const check = await sb.auth.signInWithPassword({ email, password: current });
    if (check.error) return { ok: false, field: 'current', error: 'Your current password is incorrect.' };
    const { error } = await sb.auth.updateUser({ password: next });
    return error ? { ok: false, field: 'next', error: friendlyError(error) } : { ok: true };
  }, []);

  const saveProfile = useCallback(async (patch) => {
    const s = stateRef.current;
    const nextUser = { ...s.user, ...patch };
    if (supabaseEnabled) {
      const sb = await getSupabase();
      const payload = profilePayload({ ...s, user: nextUser });
      const { error } = await sb.from('profiles').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', s.user.id);
      if (error) return { ok: false, error: friendlyError(error, "We couldn't save your changes. Please try again.") };
      syncedRef.current = JSON.stringify(payload);
    }
    update({ user: nextUser });
    return { ok: true };
  }, [update]);

  const signOutOtherDevices = useCallback(async () => {
    if (!supabaseEnabled) return { ok: true };
    const sb = await getSupabase();
    const { error } = await sb.auth.signOut({ scope: 'others' });
    return error ? { ok: false, error: friendlyError(error) } : { ok: true };
  }, []);

  const deleteAccount = useCallback(async () => {
    if (supabaseEnabled) {
      const sb = await getSupabase();
      const { error } = await sb.rpc('delete_my_account');
      if (error) return { ok: false, error: friendlyError(error, "We couldn't delete your account. Please try again.") };
      await sb.auth.signOut({ scope: 'local' });
      resetToGuest();
      return { ok: true };
    }
    await logout();
    return { ok: true };
  }, [logout, resetToGuest]);

  const resetDemo = useCallback(() => {
    forgetSignInChoice();
    setState(supabaseEnabled ? (s) => ({ ...s, cart: [], wishlist: [], coupon: null, checkout: null }) : demoState());
  }, []);

  /* ---------- Messages ---------- */

  const submitContact = useCallback(async (form) => {
    const ticket = `TKT-${Math.floor(100000 + Math.random() * 899999)}`;
    if (supabaseEnabled) {
      const sb = await getSupabase();
      const { error } = await sb.from('contact_messages').insert({
        ticket,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone || null,
        order_ref: form.order.trim() || null,
        topic: form.topic,
        message: form.message.trim(),
      });
      if (error) return { ok: false, error: friendlyError(error, "We couldn't send your message. Please try again.") };
    }
    return { ok: true, ticket };
  }, []);

  // Saves the address, then asks the newsletter-confirm Edge Function to send the
  // confirmation mail. A mail failure does not undo the sign-up; it is reported as
  // mailed: false so the page can say so.
  const subscribeNewsletter = useCallback(async (email) => {
    if (!supabaseEnabled) return { ok: true };
    const cleanEmail = email.trim().toLowerCase();
    const sb = await getSupabase();
    const { error } = await sb.from('newsletter_subscribers').insert({ email: cleanEmail });
    const already = error?.code === '23505';
    if (error && !already) return { ok: false, error: friendlyError(error, "We couldn't subscribe you. Please try again.") };

    let mailed = false;
    try {
      const { data, error: mailError } = await sb.functions.invoke('newsletter-confirm', { body: { email: cleanEmail } });
      if (mailError) throw mailError;
      mailed = data?.ok === true;
    } catch (err) {
      console.error('[ShopEase] Newsletter confirmation mail failed:', err);
    }
    return { ok: true, already, mailed };
  }, []);

  const value = {
    ...state,
    backend,
    authReady,
    recovery,
    toasts,
    notify,
    dismissToast,
    update,
    addToCart,
    setQty,
    removeLine,
    clearCart,
    isWishlisted,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    cartLines,
    totals,
    placeOrder,
    signIn,
    signUp,
    login: signIn,
    logout,
    requestPasswordReset,
    verifyResetCode,
    setNewPassword,
    changePassword,
    saveProfile,
    signOutOtherDevices,
    deleteAccount,
    resetDemo,
    submitContact,
    subscribeNewsletter,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);

// Arrival label for an order or checkout ETA (YYYY-MM-DD)
export const etaLabel = (iso) => {
  if (!iso) return '';
  if (iso === daysFromToday(0)) return 'Today, by 9 PM';
  if (iso === daysFromToday(1)) return `Tomorrow, ${isoToDate(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}`;
  return isoToDate(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
};
