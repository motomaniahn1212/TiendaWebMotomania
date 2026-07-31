"use client";

import Link from "next/link";
import Image from "next/image";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/features/cart/cart-provider";
import { siteConfig } from "@/config/site";

const navigation = [
  { label: "Productos", href: "/#productos" },
  { label: "Nuestro respaldo", href: "/#respaldo" },
  { label: "Mayoreo", href: "/#mayoreo" },
  { label: "Ubicación", href: "/#ubicacion" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { totalItems, openCart } = useCart();

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  return (
    <>
      <div className="utility-bar">
        <span>🇭🇳 TIENDA 100% HONDUREÑA</span>
        <span className="utility-hide-mobile">ENVÍOS A TODO EL PAÍS</span>
        <a
          className="utility-hide-mobile"
          href={`https://wa.me/${siteConfig.retailWhatsapp}`}
          target="_blank"
          rel="noreferrer"
        >
          ASESORÍA POR WHATSAPP
        </a>
      </div>
      <header className="site-header">
        <button
          ref={menuButtonRef}
          className="icon-button mobile-only"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
          onClick={() => setMenuOpen((value) => !value)}
        >
          {menuOpen ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>

        <Link href="/" className="brand-link" aria-label={`${siteConfig.shortName}, inicio`}>
          <Image
            src="/brand/logo.png"
            alt={siteConfig.shortName}
            width={248}
            height={72}
            loading="eager"
          />
        </Link>

        <form action="/productos" className="header-search" suppressHydrationWarning>
          <label className="sr-only" htmlFor="header-search">
            Buscar productos
          </label>
          <input
            id="header-search"
            name="q"
            type="search"
            placeholder="¿Qué necesitás para tu moto?"
          />
          <button type="submit" aria-label="Buscar">
            <Search aria-hidden />
          </button>
        </form>

        <nav className="desktop-nav" aria-label="Navegación principal">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>

        <button className="cart-trigger" type="button" onClick={openCart}>
          <ShoppingBag aria-hidden />
          <span className="cart-trigger-label">MI CARRITO</span>
          <span className="cart-badge" aria-label={`${totalItems} productos en el carrito`}>
            {totalItems > 99 ? "99+" : totalItems}
          </span>
        </button>
      </header>

      <nav
        id="mobile-navigation"
        className="mobile-navigation"
        aria-label="Navegación móvil"
        hidden={!menuOpen}
      >
        <form action="/productos" suppressHydrationWarning>
          <label className="sr-only" htmlFor="mobile-search">
            Buscar productos
          </label>
          <input
            id="mobile-search"
            name="q"
            type="search"
            placeholder="Buscar cascos, guantes..."
          />
        </form>
        {navigation.map((item) => (
          <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
            {item.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
