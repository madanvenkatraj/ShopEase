import EmptyState from '../components/EmptyState';

export default function NotFound() {
  return (
    <div className="container page">
      <EmptyState icon="help" title="This page isn't on our shelves" text="The link may be old or mistyped. Head back to the store to keep browsing." actionLabel="Go to home" actionTo="/" />
    </div>
  );
}
