"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";

const slides = [
  {
    eyebrow: "TODO PARA TU MOTO",
    title: "EQUIPATE PARA",
    accent: "CADA RUTA.",
    copy: "Protección, accesorios y equipo para disfrutar cada kilómetro.",
    image: "/hero/cascos-promo.png",
  },
  {
    eyebrow: "SELECCIÓN MOTOMANÍA",
    title: "ESTILO QUE SE VE.",
    accent: "PROTECCIÓN QUE CUENTA.",
    copy: "Explorá productos seleccionados y cotizá directamente por WhatsApp.",
    image: "/hero/accesorios-promo.png",
  },
  {
    eyebrow: "PRECIOS POR CANTIDAD",
    title: "LLEVÁ MÁS.",
    accent: "PAGÁ MEJOR.",
    copy: "Precio regular, dúo y mayorista calculado según tu cantidad.",
    image: "/hero/mayoreo-promo.png",
  },
] as const;

export function HeroCarousel() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive((value) => (value + 1) % slides.length), 5000);
    return () => window.clearInterval(timer);
  }, []);

  const move = (direction: number) =>
    setActive((value) => (value + direction + slides.length) % slides.length);

  return (
    <section className="home-hero hero-carousel" aria-roledescription="carrusel">
      {slides.map((slide, index) => (
        <div
          className={`hero-slide ${index === active ? "active" : ""}`}
          key={slide.eyebrow}
          aria-hidden={index !== active}
        >
          <Image src={slide.image} alt="" fill priority={index === 0} sizes="100vw" />
          <div className="hero-shade" aria-hidden />
          <div className="hero-accent" aria-hidden />
          <div className="hero-content content-shell">
            <p>{slide.eyebrow}</p>
            <h1>
              {slide.title}
              <br />
              <em>{slide.accent}</em>
            </h1>
            <span>{slide.copy}</span>
            <Link className="button-primary" href="/productos">
              VER PRODUCTOS <ArrowRight aria-hidden />
            </Link>
          </div>
        </div>
      ))}
      <div className="hero-carousel-controls">
        <button type="button" onClick={() => move(-1)} aria-label="Promoción anterior">
          <ArrowLeft aria-hidden />
        </button>
        <span>
          {active + 1} / {slides.length}
        </span>
        <button type="button" onClick={() => move(1)} aria-label="Siguiente promoción">
          <ArrowRight aria-hidden />
        </button>
      </div>
    </section>
  );
}
