'use client';

export default function ErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="section">
      <div className="container-narrow">
        <h1>We could not load this page</h1>
        <p role="alert">
          Please check your connection and try again. Your payment and order data
          are not affected by this page error.
        </p>
        <button className="btn btn-primary" type="button" onClick={reset}>
          Try again
        </button>
      </div>
    </section>
  );
}
