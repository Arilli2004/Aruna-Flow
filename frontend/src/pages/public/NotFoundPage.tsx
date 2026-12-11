import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
      <div className="rounded-lg border border-stonebg-300 bg-white p-8 shadow-stone">
        <p className="text-xs font-bold uppercase tracking-wider text-maroon-700">
          Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-bold text-maroon-900">
          Requested Route Not Found
        </h1>
        <p className="mt-3 text-sm text-ink-700 leading-relaxed">
          The requested page does not exist on ARUNA FLOW. Use the navigation above to visit the Public Presentation, Operations Dashboard (/admin), Devotee Portal (/devotee), or Simulation Lab (/simulation).
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/"
            className="rounded-md bg-maroon-700 px-4 py-2 text-sm font-semibold text-white hover:bg-maroon-800"
          >
            Return to Homepage
          </Link>
          <Link
            to="/admin"
            className="rounded-md border border-stonebg-300 bg-ivory-50 px-4 py-2 text-sm font-semibold text-maroon-900 hover:bg-stonebg-200"
          >
            Open Operations Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
