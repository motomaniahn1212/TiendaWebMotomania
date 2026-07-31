import Image from "next/image";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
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
        <div className="footer-shop">
          <strong>TIENDA</strong>
          <Link href="/productos">Productos</Link>
          <Link href="/#respaldo">Nuestro respaldo</Link>
          <Link href="/#mayoreo">Ventas al por mayor</Link>
          <Link href="/#ubicacion">Ubicación</Link>
        </div>
        <div className="footer-visit">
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
        <div className="footer-social">
          <strong>SEGUINOS</strong>
          {siteConfig.socials.map((social) => (
            <a key={social.label} href={social.href} target="_blank" rel="noreferrer">
              <Image
                src={`/social/${social.label.toLowerCase()}.svg`}
                alt=""
                width={18}
                height={18}
                aria-hidden
              />
              {social.label} <ExternalLink aria-hidden />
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
