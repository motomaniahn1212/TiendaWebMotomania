import Link from "next/link";

export default function NotFound() {
  return (
    <section className="system-page content-shell">
      <p className="eyebrow">ERROR 404</p>
      <h1 className="display-title">
        ESA RUTA
        <br />
        <em>NO EXISTE.</em>
      </h1>
      <p>
        El producto pudo cambiar de nombre o ya no estar publicado. Volvé al catálogo para seguir
        buscando.
      </p>
      <Link className="button-primary" href="/productos">
        IR AL CATÁLOGO
      </Link>
    </section>
  );
}
