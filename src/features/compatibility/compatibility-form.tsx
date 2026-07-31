"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { whatsappUrl } from "@/config/site";

export function CompatibilityForm() {
  const [status, setStatus] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const message = `Hola Motomanía, necesito ayuda para encontrar productos compatibles con mi moto:

Marca: ${data.get("brand")}
Modelo: ${data.get("model")}
Año: ${data.get("year")}
Busco: ${data.get("need")}

¿Me pueden recomendar opciones disponibles?`;
    setStatus("Abrimos WhatsApp con tu consulta lista para enviar.");
    window.open(whatsappUrl(message), "_blank", "noopener,noreferrer");
  }

  return (
    <form className="finder-form" onSubmit={submit}>
      <p className="eyebrow">PASO RÁPIDO · MENOS DE 1 MINUTO</p>
      <h3>Busquemos productos para tu moto.</h3>
      <label htmlFor="bike-brand">Marca</label>
      <select id="bike-brand" name="brand" required defaultValue="">
        <option value="" disabled>
          Seleccioná una marca
        </option>
        {["Honda", "Yamaha", "Suzuki", "Kawasaki", "Bajaj", "TVS", "Italika", "KTM", "Otra"].map(
          (brand) => (
            <option key={brand}>{brand}</option>
          ),
        )}
      </select>
      <div className="form-row">
        <div>
          <label htmlFor="bike-model">Modelo</label>
          <input id="bike-model" name="model" placeholder="Ej. CB190R" required maxLength={80} />
        </div>
        <div>
          <label htmlFor="bike-year">Año</label>
          <input
            id="bike-year"
            name="year"
            type="number"
            inputMode="numeric"
            min={1980}
            max={new Date().getFullYear() + 1}
            placeholder="Ej. 2025"
            required
          />
        </div>
      </div>
      <label htmlFor="bike-need">¿Qué necesitás?</label>
      <select id="bike-need" name="need" required defaultValue="">
        <option value="" disabled>
          Seleccioná una opción
        </option>
        {["Accesorios", "Repuestos", "Luces", "Llantas", "Protección", "Otro producto"].map(
          (need) => (
            <option key={need}>{need}</option>
          ),
        )}
      </select>
      <button className="button-primary" type="submit">
        CONSULTAR COMPATIBILIDAD <ArrowRight aria-hidden />
      </button>
      <p className="form-status" aria-live="polite">
        {status}
      </p>
      <small>Un asesor confirmará compatibilidad, existencia y precio final.</small>
    </form>
  );
}
