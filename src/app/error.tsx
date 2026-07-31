"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="system-page content-shell">
      <p className="eyebrow">NO PUDIMOS CARGAR ESTA RUTA</p>
      <h1 className="display-title">
        ALGO SALIÓ
        <br />
        <em>FUERA DE PISTA.</em>
      </h1>
      <p>El catálogo sigue seguro. Probá cargar esta sección otra vez o volvé más tarde.</p>
      <button className="button-primary" type="button" onClick={reset}>
        INTENTAR DE NUEVO
      </button>
    </section>
  );
}
