// Optional Supabase backend.
//
// ShopEase runs fully in the browser by default (demo mode, data in
// localStorage). When both environment variables below are set at build time,
// it switches to Supabase for sign-in, accounts, carts, wishlists, addresses,
// orders, contact messages and newsletter sign-ups.
//
//   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
//   VITE_SUPABASE_ANON_KEY=<anon or publishable key>
//
// The client library is loaded on demand, so demo mode never downloads it.

const env = import.meta.env;
const url = (env.VITE_SUPABASE_URL || '').trim();
const key = (env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

const looksValid = /^https?:\/\/[^\s/]+/i.test(url) && key.length > 20;

if ((url || key) && !looksValid) {
  console.warn('[ShopEase] Supabase settings are incomplete or invalid, so the store is running in demo mode. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
}

export const supabaseEnabled = looksValid;

let clientPromise = null;

export function getSupabase() {
  if (!supabaseEnabled) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(url, key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storageKey: 'shopease-auth',
        },
      }),
    );
  }
  return clientPromise;
}

// Turns Supabase/GoTrue errors into messages a shopper can act on.
export function friendlyError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const msg = String(error.message || error.error_description || error).toLowerCase();
  if (msg.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (msg.includes('email not confirmed')) return 'Confirm your email address first. Check your inbox for the link we sent.';
  if (msg.includes('already registered') || msg.includes('already been registered') || msg.includes('user already exists')) return 'An account with this email already exists. Sign in instead.';
  if (msg.includes('token has expired') || msg.includes('otp_expired') || msg.includes('invalid otp') || (msg.includes('token') && msg.includes('invalid'))) return 'That code is wrong or has expired. Request a new one.';
  if (msg.includes('rate limit') || msg.includes('too many') || error.status === 429) return 'Too many attempts. Wait a minute and try again.';
  if (msg.includes('should be different')) return 'New password must be different from the current one.';
  if (msg.includes('password should be') || msg.includes('weak password')) return 'Choose a stronger password with at least 8 characters, including a number.';
  if (msg.includes('failed to fetch') || msg.includes('network')) return "Can't reach the server. Check your connection and try again.";
  return error.message || fallback;
}
