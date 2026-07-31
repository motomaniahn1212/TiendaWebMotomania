"use client";

import Link from "next/link";
import { Bot, MessageCircle, Send, X } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import type {
  AssistantHandoffType,
  AssistantProductSuggestion,
  AssistantResponse,
} from "@/features/assistant/assistant-contract";
import { siteConfig, whatsappUrl } from "@/config/site";
import { useCart } from "@/features/cart/cart-provider";
import { formatHnl } from "@/lib/currency";

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
  products?: AssistantProductSuggestion[];
};

const welcomeMessage: ChatMessage = {
  id: 1,
  role: "assistant",
  content: "¡Hola! Soy MotoBot. Decime qué producto buscás o qué moto tenés y te ayudo a empezar.",
};

export function AssistantWidget() {
  const { lines } = useCart();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [handoff, setHandoff] = useState(false);
  const [handoffType, setHandoffType] = useState<AssistantHandoffType>("none");
  const [handoffReason, setHandoffReason] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const backgroundElements = Array.from(
      document.querySelectorAll<HTMLElement>(
        "body > .skip-link, body > .utility-bar, body > .site-header, body > .mobile-navigation, body > main, body > footer",
      ),
    );
    const previousStates = backgroundElements.map((element) => ({
      element,
      inert: element.inert,
      ariaHidden: element.getAttribute("aria-hidden"),
    }));
    for (const element of backgroundElements) {
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
    }
    document.body.dataset.assistantOpen = "true";
    inputRef.current?.focus();

    function manageDialogKeyboard(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = panelRef.current
        ? Array.from(
            panelRef.current.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          )
        : [];
      const first = focusable.at(0);
      const last = focusable.at(-1);
      if (!first || !last) return;

      if (
        event.shiftKey &&
        (document.activeElement === first || !panelRef.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || !panelRef.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", manageDialogKeyboard);
    return () => {
      window.removeEventListener("keydown", manageDialogKeyboard);
      delete document.body.dataset.assistantOpen;
      for (const state of previousStates) {
        state.element.inert = state.inert;
        if (state.ariaHidden === null) state.element.removeAttribute("aria-hidden");
        else state.element.setAttribute("aria-hidden", state.ariaHidden);
      }
      window.requestAnimationFrame(() => trigger?.focus());
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = input.trim();
    if (message.length < 2 || sending) return;

    const userMessage: ChatMessage = {
      id: Date.now(),
      role: "user",
      content: message,
    };
    const history = messages
      .slice(-7)
      .filter((item) => item.id !== welcomeMessage.id)
      .map(({ role, content }) => ({ role, content }));
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setSending(true);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...history, { role: "user", content: message }],
          cart: lines,
          page: { path: window.location.pathname },
        }),
      });
      const payload = (await response.json()) as
        AssistantResponse | { error?: { code?: string; message?: string } };
      if (!response.ok || !("reply" in payload)) {
        const message =
          "error" in payload ? payload.error?.message : "No pudimos responder en este momento.";
        throw new Error(message || "No pudimos responder en este momento.");
      }
      setHandoff(payload.handoff);
      setHandoffType(payload.handoffType);
      setHandoffReason(payload.handoffReason);
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: payload.reply,
          products: payload.suggestions,
        },
      ]);
    } catch (caught) {
      setHandoff(true);
      setHandoffType("human");
      setHandoffReason("La ayuda automática no está disponible.");
      setError(caught instanceof Error ? caught.message : "No pudimos responder en este momento.");
    } finally {
      setSending(false);
    }
  }

  const handoffUrl = whatsappUrl(
    `Hola, vengo de MotoBot y necesito ayuda. Motivo: ${handoffReason || "consulta de catálogo"}.`,
  );

  return (
    <div className="assistant-root">
      {open ? (
        <section
          ref={panelRef}
          id="assistant-panel"
          className="assistant-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assistant-title"
        >
          <header>
            <div className="assistant-avatar" aria-hidden>
              <Bot />
            </div>
            <div>
              <h2 id="assistant-title">MotoBot</h2>
              <p>Asistente del catálogo</p>
            </div>
            <button type="button" aria-label="Cerrar MotoBot" onClick={() => setOpen(false)}>
              <X aria-hidden />
            </button>
          </header>

          <div className="assistant-messages" ref={scrollRef} aria-live="polite">
            {messages.map((message) => (
              <article key={message.id} className={`assistant-message ${message.role}`}>
                <p>{message.content}</p>
                {message.products?.length ? (
                  <div className="assistant-products">
                    {message.products.map((product) => (
                      <Link
                        key={product.slug}
                        href={`/productos/${product.slug}`}
                        onClick={() => setOpen(false)}
                      >
                        <strong>{product.name}</strong>
                        <span>Desde {formatHnl(product.priceCents)} →</span>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </article>
            ))}
            {sending ? (
              <p className="assistant-typing" role="status">
                MotoBot está buscando…
              </p>
            ) : null}
            {error ? <p className="assistant-error">{error}</p> : null}
          </div>

          {handoff && handoffType === "wholesale" ? (
            <div className="assistant-wholesale-handoff">
              <strong>ASESORES MAYORISTAS</strong>
              <div>
                {siteConfig.wholesaleAdvisors.map((advisor) => (
                  <a
                    key={advisor.phone}
                    href={whatsappUrl(
                      "Hola, vengo de MotoBot y necesito una cotización mayorista.",
                      advisor.phone,
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {advisor.name} ↗
                  </a>
                ))}
              </div>
            </div>
          ) : handoff ? (
            <a className="assistant-handoff" href={handoffUrl} target="_blank" rel="noreferrer">
              Hablar con un asesor por WhatsApp ↗
            </a>
          ) : (
            <span className="assistant-handoff-placeholder">
              Busco primero en el catálogo público.
            </span>
          )}
          <form onSubmit={submit}>
            <label className="sr-only" htmlFor="assistant-input">
              Escribí tu consulta para MotoBot
            </label>
            <input
              ref={inputRef}
              id="assistant-input"
              value={input}
              maxLength={500}
              placeholder="Ej. casco talla M o luces para mi moto"
              onChange={(event) => setInput(event.target.value)}
            />
            <button type="submit" disabled={sending || input.trim().length < 2}>
              <Send aria-hidden />
              <span className="sr-only">Enviar mensaje</span>
            </button>
          </form>
          <small>Puede equivocarse. Confirmá compatibilidad y existencia con un asesor.</small>
        </section>
      ) : null}

      <button
        ref={triggerRef}
        className="assistant-trigger"
        type="button"
        aria-label={open ? "Cerrar MotoBot" : "Abrir MotoBot"}
        aria-hidden={open}
        aria-expanded={open}
        aria-controls="assistant-panel"
        tabIndex={open ? -1 : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        <MessageCircle aria-hidden />
        <span>
          <strong>MOTOBOT</strong>
          ¿Qué necesitás?
        </span>
        <i aria-label={`${siteConfig.shortName} en línea`} />
      </button>
    </div>
  );
}
