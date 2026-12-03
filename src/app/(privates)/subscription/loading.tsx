export default function SubscriptionLoading() {
  return (
    <div className="space-y-6">
      <section className="rounded-card bg-card-bg p-6 shadow-card">
        <div className="h-6 w-56 animate-pulse rounded bg-card-border" />
        <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-btn-muted" />
      </section>

      <section className="rounded-card bg-card-bg p-6 shadow-card md:p-8">
        <div className="mb-4 flex items-center gap-3">
          <div className="h-6 w-32 animate-pulse rounded bg-card-border" />
          <div className="h-5 w-20 animate-pulse rounded-full bg-btn-muted" />
        </div>
        <div className="h-4 w-full max-w-xl animate-pulse rounded bg-btn-muted" />
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="h-11 animate-pulse rounded-btn-input bg-btn-muted" />
          <div className="h-11 animate-pulse rounded-btn-input bg-btn-muted" />
        </div>
        <div className="mt-6 h-11 w-40 animate-pulse rounded-btn-input bg-btn-muted" />
      </section>
    </div>
  );
}
