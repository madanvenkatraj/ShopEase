// Newsletter confirmation mail.
//
// Called by the website right after an email is saved to newsletter_subscribers.
// It sends one confirmation mail per subscriber, through the Resend mail API.
//
// Deploy:  supabase functions deploy newsletter-confirm
// Secrets (set in Supabase, never in this repository):
//   supabase secrets set RESEND_API_KEY=<key> MAIL_FROM="ShopEase <news@your-verified-domain>"
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase to every function.
//
// Safety: a mail is only sent to an address that already has a row in
// newsletter_subscribers, and only once. confirmation_sent_at is claimed before
// sending, so repeated calls cannot mail the same address again.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAIL_SUBJECT = 'Confirm your ShopEase newsletter subscription';
const MAIL_TEXT = [
  'Thanks for subscribing to the ShopEase newsletter.',
  '',
  'This email confirms that your address is on our list.',
  'If you did not sign up, you can ignore this message.',
  '',
  'ShopEase',
].join('\n');

const json = (body: Record<string, unknown>, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const mailFailed = (): Response =>
  json({ error: { code: 'MAIL_FAILED', message: "We couldn't send the confirmation email. Please try again later." } }, 502);

// Returns the normalised address, or null when the payload has no valid email.
function readEmail(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null || !('email' in payload)) return null;
  const raw = payload.email;
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && EMAIL_PATTERN.test(email) ? email : null;
}

// PostgREST URL for one subscriber. onlyUnsent limits it to rows without a confirmation yet.
function subscriberUrl(baseUrl: string, email: string, onlyUnsent: boolean): string {
  const url = new URL('/rest/v1/newsletter_subscribers', baseUrl);
  url.searchParams.set('email', `eq.${email}`);
  if (onlyUnsent) url.searchParams.set('confirmation_sent_at', 'is.null');
  return url.toString();
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') {
    return json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST.' } }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const apiKey = Deno.env.get('RESEND_API_KEY');
  const mailFrom = Deno.env.get('MAIL_FROM');
  const missing = [
    !supabaseUrl && 'SUPABASE_URL',
    !serviceKey && 'SUPABASE_SERVICE_ROLE_KEY',
    !apiKey && 'RESEND_API_KEY',
    !mailFrom && 'MAIL_FROM',
  ].filter(Boolean);
  if (!supabaseUrl || !serviceKey || !apiKey || !mailFrom) {
    // Log the names of the missing settings only, never their values.
    console.error(JSON.stringify({ event: 'newsletter_confirm_not_configured', missing }));
    return json({ error: { code: 'NOT_CONFIGURED', message: 'The confirmation email is not set up yet.' } }, 500);
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return json({ error: { code: 'INVALID_JSON', message: 'Send the email as JSON.' } }, 400);
  }
  const email = readEmail(payload);
  if (!email) {
    return json({ error: { code: 'INVALID_EMAIL', message: 'Enter a valid email address.' } }, 400);
  }

  const dbHeaders: Record<string, string> = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };

  // Claim the send. Only an existing subscriber who has not had a confirmation gets one.
  const claim = await fetch(subscriberUrl(supabaseUrl, email, true), {
    method: 'PATCH',
    headers: dbHeaders,
    body: JSON.stringify({ confirmation_sent_at: new Date().toISOString() }),
  });
  if (!claim.ok) {
    console.error(JSON.stringify({ event: 'newsletter_confirm_claim_failed', status: claim.status }));
    return json({ error: { code: 'SAVE_FAILED', message: "We couldn't prepare your confirmation email. Please try again." } }, 500);
  }
  const claimed: unknown = await claim.json();
  if (!Array.isArray(claimed) || claimed.length === 0) {
    // Not a subscriber, or already confirmed. Nothing to send.
    return json({ ok: true, sent: false });
  }

  // Give the claim back if the mail does not go out, so a later call can retry.
  const releaseClaim = async (): Promise<void> => {
    const release = await fetch(subscriberUrl(supabaseUrl, email, false), {
      method: 'PATCH',
      headers: dbHeaders,
      body: JSON.stringify({ confirmation_sent_at: null }),
    });
    if (!release.ok) console.error(JSON.stringify({ event: 'newsletter_confirm_release_failed', status: release.status }));
  };

  let mailResponse: Response;
  try {
    mailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: mailFrom, to: [email], subject: MAIL_SUBJECT, text: MAIL_TEXT }),
    });
  } catch {
    await releaseClaim();
    console.error(JSON.stringify({ event: 'newsletter_confirm_send_failed', reason: 'network' }));
    return mailFailed();
  }

  if (!mailResponse.ok) {
    await releaseClaim();
    console.error(JSON.stringify({ event: 'newsletter_confirm_send_failed', status: mailResponse.status }));
    return mailFailed();
  }

  console.log(JSON.stringify({ event: 'newsletter_confirm_sent' }));
  return json({ ok: true, sent: true });
});
