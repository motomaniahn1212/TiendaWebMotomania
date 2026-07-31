import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock3,
  MapPin,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Tags,
} from "lucide-react";
import { unstable_cache } from "next/cache";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { HeroCarousel } from "@/components/home/hero-carousel";
import { WholesaleForm } from "@/features/wholesale/wholesale-form";
import { createCatalogRepository } from "@/server/repositories/catalog-repository";
import { demoProducts } from "@/data/demo-products";
import { siteConfig, whatsappUrl } from "@/config/site";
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

      <HeroCarousel />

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

      <section className="finder-section" id="respaldo">
        <div className="content-shell editorial-grid trust-grid">
          <div className="editorial-copy">
            <p className="eyebrow">MOTOMANÍA ESTÁ CON VOS</p>
            <h2 className="display-title">
              RODÁ TRANQUILO.
              <br />
              <em>TE RESPALDAMOS.</em>
            </h2>
            <p className="section-copy">
              Encontrá equipo, accesorios y repuestos con atención humana para confirmar cada
              detalle antes de tu compra.
            </p>
            <div className="trust-actions">
              <Link className="button-primary" href="/productos">
                VER PRODUCTOS <ArrowRight aria-hidden />
              </Link>
              <a
                className="button-outline"
                href={whatsappUrl(
                  "Hola, quiero recibir asesoría sobre los productos de Motomanía.",
                )}
                target="_blank"
                rel="noreferrer"
              >
                HABLAR CON UN ASESOR
              </a>
            </div>
          </div>
          <div className="trust-panel" aria-label="Beneficios de comprar en Motomanía">
            <article>
              <PackageCheck aria-hidden />
              <div>
                <strong>PRODUCTOS SELECCIONADOS</strong>
                <p>Equipo y accesorios pensados para motociclistas.</p>
              </div>
            </article>
            <article>
              <ShieldCheck aria-hidden />
              <div>
                <strong>ASESORÍA PERSONALIZADA</strong>
                <p>Confirmamos los detalles importantes antes de comprar.</p>
              </div>
            </article>
            <article>
              <Tags aria-hidden />
              <div>
                <strong>MEJOR PRECIO POR CANTIDAD</strong>
                <p>Precios dúo y mayorista aplicados automáticamente.</p>
              </div>
            </article>
            <article>
              <MessageCircle aria-hidden />
              <div>
                <strong>COTIZACIÓN POR WHATSAPP</strong>
                <p>Prepará tu carrito y continuá con atención humana.</p>
              </div>
            </article>
          </div>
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
          <div className="location-map">
            <iframe
              src={siteConfig.address.mapsEmbed}
              title="Mapa de ubicación de Motomanía Honduras"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      <section className="channel-section">
        <div className="channel-marquee" aria-hidden>
          OFERTAS · NOVEDADES · RUTAS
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
