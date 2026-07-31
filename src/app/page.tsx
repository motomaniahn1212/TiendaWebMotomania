import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Clock3, MapPin, PackageCheck, ShieldCheck } from "lucide-react";
import { unstable_cache } from "next/cache";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { CompatibilityForm } from "@/features/compatibility/compatibility-form";
import { WholesaleForm } from "@/features/wholesale/wholesale-form";
import { createCatalogRepository } from "@/server/repositories/catalog-repository";
import { demoProducts } from "@/data/demo-products";
import { siteConfig } from "@/config/site";
import { serializeJsonLd } from "@/lib/json-ld";

const getFeaturedProducts = unstable_cache(
  async () => {
    const repository = createCatalogRepository({ demoProducts });
    const result = await repository.list({ page: 1, pageSize: 4, featured: true });
    return result.items;
  },
  ["home-featured-products"],
  { revalidate: 300, tags: ["catalog"] },
);

export default async function HomePage() {
  const featuredProducts = await getFeaturedProducts();
  const localBusiness = {
    "@context": "https://schema.org",
    "@type": "MotorcycleDealer",
    name: siteConfig.name,
    url: siteConfig.url,
    image: `${siteConfig.url}/og.png`,
    telephone: `+${siteConfig.retailWhatsapp}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.address.full,
      addressCountry: "HN",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(localBusiness) }}
      />

      <section className="home-hero">
        <Image
          src="/products/demo-motorcycle.webp"
          alt="Motociclista listo para recorrer Honduras"
          fill
          loading="eager"
          fetchPriority="high"
          sizes="100vw"
        />
        <div className="hero-shade" aria-hidden />
        <div className="hero-accent" aria-hidden />
        <div className="hero-content content-shell">
          <p>TODO PARA TU MOTO</p>
          <h1>
            ¿QUÉ LE HACE FALTA
            <br />
            <em>A TU MOTO?</em>
          </h1>
          <span>Encontrá equipo, protección y accesorios para vivir mejor cada ruta.</span>
          <Link className="button-primary" href="/productos">
            EXPLORAR CATÁLOGO <ArrowRight aria-hidden />
          </Link>
        </div>
        <div className="hero-proof">
          <strong>100%</strong>
          <span>
            PASIÓN
            <br />
            POR LAS MOTOS
          </span>
        </div>
      </section>

      <section className="benefit-strip" aria-label="Beneficios de Motomanía">
        <article>
          <PackageCheck aria-hidden />
          <span>
            <strong>ENVÍOS NACIONALES</strong>
            Recibí tu pedido en cualquier parte de Honduras.
          </span>
        </article>
        <article>
          <ShieldCheck aria-hidden />
          <span>
            <strong>ATENCIÓN REAL</strong>
            Te ayudamos a elegir talla y equipo correcto.
          </span>
        </article>
        <article>
          <Check aria-hidden />
          <span>
            <strong>COMPRA CONFIABLE</strong>
            Confirmá existencia y pedido por WhatsApp.
          </span>
        </article>
      </section>

      <section className="catalog-section" id="productos">
        <div className="content-shell">
          <div className="section-heading">
            <div>
              <p className="eyebrow">LO MÁS BUSCADO</p>
              <h2 className="display-title">
                PRODUCTOS
                <br />
                <em>DESTACADOS</em>
              </h2>
            </div>
            <div className="section-heading-side">
              <p>
                Precios en lempiras. La disponibilidad, talla, color y precio final se confirman con
                un asesor.
              </p>
              <Link className="button-outline" href="/productos">
                VER CATÁLOGO COMPLETO <ArrowRight aria-hidden />
              </Link>
            </div>
          </div>
          <ProductGrid products={featuredProducts} />
        </div>
      </section>

      <section className="finder-section" id="compatibilidad">
        <div className="content-shell editorial-grid">
          <div className="editorial-copy">
            <p className="eyebrow">ENCONTRÁ LO CORRECTO A LA PRIMERA</p>
            <h2 className="display-title">
              ¿QUÉ MOTO
              <br />
              <em>TENÉS?</em>
            </h2>
            <p className="section-copy">
              Contanos qué moto usás y qué estás buscando. Un asesor verificará compatibilidad antes
              de que hagás tu compra.
            </p>
            <ul className="feature-list">
              <li>
                <Check aria-hidden /> Evitá comprar piezas incorrectas
              </li>
              <li>
                <Check aria-hidden /> Recibí recomendaciones para tu modelo
              </li>
              <li>
                <Check aria-hidden /> Confirmá existencia por WhatsApp
              </li>
            </ul>
          </div>
          <CompatibilityForm />
        </div>
      </section>

      <section className="wholesale-section" id="mayoreo">
        <div className="content-shell editorial-grid">
          <div className="wholesale-copy">
            <p className="eyebrow">VENTAS PARA NEGOCIOS EN HONDURAS</p>
            <h2 className="display-title">
              HACÉ CRECER
              <br />
              <em>TU NEGOCIO.</em>
            </h2>
            <p>
              Comprá por volumen con precios especiales, variedad y atención de un asesor durante
              toda la cotización.
            </p>
            <div className="wholesale-minimum">
              <span>PEDIDO MÍNIMO</span>
              <strong>10+</strong>
              <small>UNIDADES</small>
            </div>
          </div>
          <div className="wholesale-panel">
            <p className="eyebrow">COTIZACIÓN PARA NEGOCIOS</p>
            <h3>SOLICITUD MAYORISTA.</h3>
            <p>Completá tus datos y abriremos WhatsApp con la solicitud preparada.</p>
            <WholesaleForm />
          </div>
        </div>
      </section>

      <section className="location-section" id="ubicacion">
        <div className="content-shell editorial-grid">
          <div className="location-copy">
            <p className="eyebrow">VENÍ A CONOCERNOS</p>
            <h2 className="display-title">
              TU PRÓXIMA
              <br />
              <em>RUTA EMPIEZA AQUÍ.</em>
            </h2>
            <div className="location-facts">
              <div>
                <MapPin aria-hidden />
                <span>
                  <strong>UBICACIÓN</strong>
                  {siteConfig.address.full}
                </span>
              </div>
              <div>
                <Clock3 aria-hidden />
                <span>
                  <strong>HORARIO</strong>
                  {siteConfig.schedule.map((item) => `${item.days}: ${item.hours}`).join(" · ")}
                </span>
              </div>
            </div>
            <div className="location-actions">
              <a
                className="button-primary"
                href={siteConfig.address.maps}
                target="_blank"
                rel="noreferrer"
              >
                ABRIR EN GOOGLE MAPS <ArrowRight aria-hidden />
              </a>
              <a
                className="button-outline"
                href={siteConfig.address.arrivalVideo}
                target="_blank"
                rel="noreferrer"
              >
                VER CÓMO LLEGAR ↗
              </a>
            </div>
          </div>
          <div className="location-visual" aria-label="Motomanía en el centro de Honduras">
            <span>1 &amp; 2 CALLE</span>
            <strong>7ª AVENIDA</strong>
            <small>BARRIO EL CENTRO · HONDURAS</small>
          </div>
        </div>
      </section>

      <section className="channel-section">
        <div className="channel-marquee" aria-hidden>
          OFERTAS · NOVEDADES · RUTAS · OFERTAS · NOVEDADES · RUTAS
        </div>
        <div className="channel-content content-shell">
          <div>
            <p>UNITE AL CANAL OFICIAL</p>
            <h2>
              TODO MOTOMANÍA
              <br />
              EN TU WHATSAPP.
            </h2>
          </div>
          <a
            className="button-secondary"
            href={siteConfig.whatsappChannel}
            target="_blank"
            rel="noreferrer"
          >
            QUIERO UNIRME <ArrowRight aria-hidden />
          </a>
        </div>
      </section>
    </>
  );
}
