// Shown while the signed-in account is being loaded (Supabase mode).
export default function PageLoader({ label = 'Loading your account…' }) {
  return (
    <div className="container page page-loader" role="status" aria-live="polite">
      <span className="spinner" />
      <span>{label}</span>
    </div>
  );
}
