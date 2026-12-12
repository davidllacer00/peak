/** Mismo contenido que la 404 por defecto de Next, con el diseño de PEAK. */
export default function NotFound() {
  return (
    <main className="grid place-items-center px-4 py-24 text-center">
      <div>
        <h1 className="text-7xl text-brand tabular-nums">404</h1>
        <p lang="en" className="mt-4 text-lg text-ink-soft">This page could not be found.</p>
      </div>
    </main>
  );
}
