import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-grid content-shell">
        <div className="footer-brand">
          <Image
            src="/brand/logo.png"
            alt={siteConfig.shortName}
            width={250}
            height={72}
            loading="eager"
          />
          <p>Equipamiento, accesorios y repuestos para vivir la moto.</p>
        </div>
        <div>
          <strong>TIENDA</strong>
          <Link href="/productos">Productos</Link>
          <Link href="/#compatibilidad">Para tu moto</Link>
          <Link href="/#mayoreo">Ventas al por mayor</Link>
          <Link href="/#ubicacion">Ubicación</Link>
        </div>
        <div>
          <strong>VISITANOS</strong>
          <p>
            {siteConfig.address.full}
            <br />
            {siteConfig.address.short}
          </p>
          {siteConfig.schedule.map((item) => (
            <p key={item.days}>
              {item.days}
              <br />
              {item.hours}
            </p>
          ))}
        </div>
        <div>
          <strong>SEGUINOS</strong>
          {siteConfig.socials.map((social) => (
            <a key={social.label} href={social.href} target="_blank" rel="noreferrer">
              {social.label} ↗
            </a>
          ))}
        </div>
      </div>
      <div className="footer-bottom content-shell">
        <span>© {new Date().getFullYear()} MOTOMANÍA HONDURAS</span>
        <span>HECHO PARA RODAR 🇭🇳</span>
      </div>
    </footer>
  );
}
