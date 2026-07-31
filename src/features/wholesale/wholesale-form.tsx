"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { siteConfig, whatsappUrl } from "@/config/site";

export function WholesaleForm() {
  const [status, setStatus] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const advisor = siteConfig.wholesaleAdvisors.find((item) => item.phone === data.get("advisor"));
    if (!advisor) return;

    const message = `Hola ${advisor.name}, quiero solicitar una cotización mayorista en Motomanía.

Nombre: ${data.get("name")}
Negocio: ${data.get("business")}
Ciudad: ${data.get("city")}
Teléfono: ${data.get("phone")}
Productos de interés: ${data.get("products")}
Cantidad aproximada: ${data.get("quantity")}
Detalle: ${data.get("details") || "Sin detalle adicional"}`;

    setStatus("Abrimos WhatsApp con tus datos listos para enviar.");
    window.open(whatsappUrl(message, advisor.phone), "_blank", "noopener,noreferrer");
  }

  return (
    <form className="wholesale-form" onSubmit={submit}>
      <div>
        <label htmlFor="wholesale-name">Nombre completo</label>
        <input id="wholesale-name" name="name" autoComplete="name" required />
      </div>
      <div>
        <label htmlFor="wholesale-business">Negocio o tienda</label>
        <input id="wholesale-business" name="business" autoComplete="organization" required />
      </div>
      <div>
        <label htmlFor="wholesale-city">Ciudad</label>
        <input id="wholesale-city" name="city" autoComplete="address-level2" required />
      </div>
      <div>
        <label htmlFor="wholesale-phone">Teléfono / WhatsApp</label>
        <input
          id="wholesale-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          minLength={8}
          required
        />
      </div>
      <div>
        <label htmlFor="wholesale-products">Productos de interés</label>
        <select id="wholesale-products" name="products" required defaultValue="">
          <option value="" disabled>
            Seleccioná una opción
          </option>
          <option>Cascos</option>
          <option>Guantes y protección</option>
          <option>Accesorios</option>
          <option>Repuestos y luces</option>
          <option>Surtido variado</option>
        </select>
      </div>
      <div>
        <label htmlFor="wholesale-quantity">Cantidad aproximada</label>
        <select id="wholesale-quantity" name="quantity" required defaultValue="">
          <option value="" disabled>
            Seleccioná una cantidad
          </option>
          <option>10 a 20 unidades</option>
          <option>21 a 50 unidades</option>
          <option>51 a 100 unidades</option>
          <option>Más de 100 unidades</option>
        </select>
      </div>
      <div className="full-field">
        <label htmlFor="wholesale-advisor">Asesor preferido</label>
        <select id="wholesale-advisor" name="advisor" required defaultValue="">
          <option value="" disabled>
            Seleccioná un asesor
          </option>
          {siteConfig.wholesaleAdvisors.map((advisor) => (
            <option key={advisor.phone} value={advisor.phone}>
              {advisor.name} · Mayoreo
            </option>
          ))}
        </select>
      </div>
      <div className="full-field">
        <label htmlFor="wholesale-details">
          ¿Qué necesitás? <span>Opcional</span>
        </label>
        <textarea
          id="wholesale-details"
          name="details"
          rows={3}
          maxLength={500}
          placeholder="Contanos qué productos o marcas buscás"
        />
      </div>
      <button className="button-secondary full-field" type="submit">
        ENVIAR SOLICITUD POR WHATSAPP <ArrowRight aria-hidden />
      </button>
      <p className="form-status full-field" aria-live="polite">
        {status}
      </p>
    </form>
  );
}
