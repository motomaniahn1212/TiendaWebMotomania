(() => {
  const widgetMarkup = `
    <section class="wa-widget" id="waWidget" aria-label="Asistente virtual de Motomanía">
      <div class="wa-panel" id="waPanel" role="dialog" aria-labelledby="aiChatTitle" aria-hidden="true">
        <header class="ai-panel-head">
          <span class="ai-bot-avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path fill="currentColor" d="M11 2h2v2.08A8 8 0 0 1 20 12v4a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-4a8 8 0 0 1 7-7.92V2Zm1 4a6 6 0 0 0-6 6v4a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-4a6 6 0 0 0-6-6Zm-3 5.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Zm6 0a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM9 20h6v2H9v-2Z"/></svg>
          </span>
          <div class="ai-head-copy">
            <span class="ai-eyebrow">ASISTENTE VIRTUAL</span>
            <h2 id="aiChatTitle">MotoBot IA</h2>
            <p class="ai-status"><i></i>Listo para ayudarte</p>
          </div>
          <button class="ai-close" id="aiChatClose" type="button" aria-label="Cerrar asistente">×</button>
        </header>

        <div class="ai-chat-body" id="aiChatMessages" role="log" aria-live="polite" aria-relevant="additions">
          <div class="ai-message ai-message-bot">¡Hola! Soy el asistente virtual de Motomanía. Puedo ayudarte con productos, precios, tallas, ubicación y mayoreo. ¿Qué necesitás para tu moto?</div>
        </div>

        <div class="ai-quick-actions" id="aiQuickActions" aria-label="Preguntas rápidas">
          <button type="button" data-ai-message="Busco un casco, ¿qué opciones tienen?">Busco un casco</button>
          <button type="button" data-ai-message="¿Cómo funcionan el precio regular, dúo y mayorista?">Ver precios</button>
          <button type="button" data-ai-message="Quiero comprar al por mayor">Quiero mayoreo</button>
          <button type="button" data-ai-message="¿Dónde están ubicados y cuál es el horario?">Ubicación</button>
        </div>

        <section class="ai-handoff" id="aiHandoff" aria-label="Asesores recomendados" aria-live="polite" hidden>
          <div class="ai-handoff-title">
            <span aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M17.5 14.4c-.3-.2-1.7-.9-2-1s-.5-.2-.7.2-.8 1-.9 1.2-.3.2-.6.1a8 8 0 0 1-2.4-1.5 9 9 0 0 1-1.6-2c-.2-.4 0-.5.1-.7l.5-.5c.2-.2.2-.3.3-.5s0-.4 0-.5-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5 0-.8.4a3 3 0 0 0-1 2.2c0 1.3 1 2.6 1.1 2.8s1.9 2.9 4.6 4c1.7.8 2.4.8 3.2.7.5 0 1.7-.7 1.9-1.4s.2-1.2.2-1.3-.2-.2-.5-.4zM12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2z"/></svg>
            </span>
            <div><strong id="aiHandoffHeading">MotoBot recomienda atención humana</strong><p id="aiHandoffDescription">Elegí una asesora para continuar por WhatsApp.</p></div>
          </div>
          <div class="wa-agents" data-ai-agent-group="retail">
            <a href="#" data-ai-advisor="Shirley Zúniga" data-ai-phone="50488126870" target="_blank" rel="noopener">
              <span class="wa-avatar">S</span>
              <span class="wa-agent-copy"><strong>Shirley Zúniga</strong><small>Asesora de ventas</small></span>
              <svg class="wa-agent-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.7-.9-2-1s-.5-.2-.7.2-.8 1-.9 1.2-.3.2-.6.1a8 8 0 0 1-2.4-1.5 9 9 0 0 1-1.6-2c-.2-.4 0-.5.1-.7l.5-.5c.2-.2.2-.3.3-.5s0-.4 0-.5-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5 0-.8.4a3 3 0 0 0-1 2.2c0 1.3 1 2.6 1.1 2.8s1.9 2.9 4.6 4c1.7.8 2.4.8 3.2.7.5 0 1.7-.7 1.9-1.4s.2-1.2.2-1.3-.2-.2-.5-.4zM12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2z"/></svg>
            </a>
            <a href="#" data-ai-advisor="Angie" data-ai-phone="50487402478" target="_blank" rel="noopener">
              <span class="wa-avatar">A</span>
              <span class="wa-agent-copy"><strong>Angie</strong><small>Asesora de tienda</small></span>
              <svg class="wa-agent-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.7-.9-2-1s-.5-.2-.7.2-.8 1-.9 1.2-.3.2-.6.1a8 8 0 0 1-2.4-1.5 9 9 0 0 1-1.6-2c-.2-.4 0-.5.1-.7l.5-.5c.2-.2.2-.3.3-.5s0-.4 0-.5-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5 0-.8.4a3 3 0 0 0-1 2.2c0 1.3 1 2.6 1.1 2.8s1.9 2.9 4.6 4c1.7.8 2.4.8 3.2.7.5 0 1.7-.7 1.9-1.4s.2-1.2.2-1.3-.2-.2-.5-.4zM12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2z"/></svg>
            </a>
          </div>
          <div class="wa-agents" data-ai-agent-group="wholesale" hidden>
            <a href="#" data-ai-advisor="Javier" data-ai-phone="50496557902" target="_blank" rel="noopener">
              <span class="wa-avatar">J</span>
              <span class="wa-agent-copy"><strong>Javier</strong><small>Asesor de mayoreo</small></span>
              <svg class="wa-agent-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.7-.9-2-1s-.5-.2-.7.2-.8 1-.9 1.2-.3.2-.6.1a8 8 0 0 1-2.4-1.5 9 9 0 0 1-1.6-2c-.2-.4 0-.5.1-.7l.5-.5c.2-.2.2-.3.3-.5s0-.4 0-.5-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5 0-.8.4a3 3 0 0 0-1 2.2c0 1.3 1 2.6 1.1 2.8s1.9 2.9 4.6 4c1.7.8 2.4.8 3.2.7.5 0 1.7-.7 1.9-1.4s.2-1.2.2-1.3-.2-.2-.5-.4zM12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2z"/></svg>
            </a>
            <a href="#" data-ai-advisor="Cesia" data-ai-phone="50432459893" target="_blank" rel="noopener">
              <span class="wa-avatar">C</span>
              <span class="wa-agent-copy"><strong>Cesia</strong><small>Asesora de mayoreo</small></span>
              <svg class="wa-agent-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.7-.9-2-1s-.5-.2-.7.2-.8 1-.9 1.2-.3.2-.6.1a8 8 0 0 1-2.4-1.5 9 9 0 0 1-1.6-2c-.2-.4 0-.5.1-.7l.5-.5c.2-.2.2-.3.3-.5s0-.4 0-.5-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5 0-.8.4a3 3 0 0 0-1 2.2c0 1.3 1 2.6 1.1 2.8s1.9 2.9 4.6 4c1.7.8 2.4.8 3.2.7.5 0 1.7-.7 1.9-1.4s.2-1.2.2-1.3-.2-.2-.5-.4zM12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2z"/></svg>
            </a>
            <a href="#" data-ai-advisor="Douglas" data-ai-phone="50433579425" target="_blank" rel="noopener">
              <span class="wa-avatar">D</span>
              <span class="wa-agent-copy"><strong>Douglas</strong><small>Asesor de mayoreo</small></span>
              <svg class="wa-agent-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.7-.9-2-1s-.5-.2-.7.2-.8 1-.9 1.2-.3.2-.6.1a8 8 0 0 1-2.4-1.5 9 9 0 0 1-1.6-2c-.2-.4 0-.5.1-.7l.5-.5c.2-.2.2-.3.3-.5s0-.4 0-.5-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5 0-.8.4a3 3 0 0 0-1 2.2c0 1.3 1 2.6 1.1 2.8s1.9 2.9 4.6 4c1.7.8 2.4.8 3.2.7.5 0 1.7-.7 1.9-1.4s.2-1.2.2-1.3-.2-.2-.5-.4zM12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2z"/></svg>
            </a>
          </div>
        </section>

        <form class="ai-chat-form" id="aiChatForm">
          <label class="ai-sr-only" for="aiChatInput">Escribí tu consulta</label>
          <input id="aiChatInput" type="text" maxlength="600" autocomplete="off" placeholder="Preguntame sobre tu moto…" required>
          <button id="aiChatSend" type="submit" aria-label="Enviar mensaje">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3.4 20.4 17.45-7.48a1 1 0 0 0 0-1.84L3.4 3.6a1 1 0 0 0-1.36 1.1l1.05 5.46a1 1 0 0 0 .87.8l9.54 1.04-9.54 1.04a1 1 0 0 0-.87.8L2.04 19.3a1 1 0 0 0 1.36 1.1Z"/></svg>
          </button>
        </form>
        <p class="ai-chat-note">La IA puede equivocarse. Existencia, compatibilidad y compra final se confirman con una asesora.</p>
      </div>

      <button class="wa-toggle" id="waToggle" type="button" aria-label="Abrir MotoBot, asistente virtual" aria-controls="waPanel" aria-expanded="false">
        <span class="wa-label">Preguntale a MotoBot<small>RESPUESTA CON IA</small></span>
        <span class="wa-circle">
          <svg class="wa-open-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7.3L7 21.5V18H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Zm3.7 4.1-.46 1.06-1.05.45 1.05.46.46 1.05.45-1.05 1.06-.46-1.06-.45-.45-1.06Zm6-1.8-.65 1.5-1.5.65 1.5.65.65 1.5.65-1.5 1.5-.65-1.5-.65-.65-1.5Zm-2.2 5.8-.42.96-.95.42.95.41.42.96.41-.96.96-.41-.96-.42-.41-.96Z"/></svg>
          <b class="wa-close-icon">×</b>
        </span>
      </button>
    </section>`;

  document.body.insertAdjacentHTML("beforeend",widgetMarkup);

  const widget = document.querySelector("#waWidget");
  const panel = document.querySelector("#waPanel");
  const toggle = document.querySelector("#waToggle");
  const closeButton = document.querySelector("#aiChatClose");
  const form = document.querySelector("#aiChatForm");
  const input = document.querySelector("#aiChatInput");
  const sendButton = document.querySelector("#aiChatSend");
  const chat = document.querySelector("#aiChatMessages");
  const quickActions = document.querySelector("#aiQuickActions");
  const handoff = document.querySelector("#aiHandoff");
  const handoffHeading = document.querySelector("#aiHandoffHeading");
  const handoffDescription = document.querySelector("#aiHandoffDescription");
  const conversation = [];
  let waiting = false;
  let activeHandoffReason = "";

  function setPanel(open){
    panel.classList.toggle("open",open);
    widget.classList.toggle("active",open);
    toggle.setAttribute("aria-expanded",String(open));
    panel.setAttribute("aria-hidden",String(!open));
    if(open && window.matchMedia("(min-width: 701px)").matches){
      window.setTimeout(() => input.focus(),180);
    }
  }

  function scrollChat(){
    window.requestAnimationFrame(() => {
      chat.scrollTop = chat.scrollHeight;
    });
  }

  function addMessage(role,text,extraClass = ""){
    const message = document.createElement("div");
    message.className = `ai-message ai-message-${role}${extraClass ? ` ${extraClass}` : ""}`;
    message.textContent = text;
    chat.appendChild(message);
    scrollChat();
    return message;
  }

  function addTyping(){
    const typing = document.createElement("div");
    typing.className = "ai-message ai-message-bot ai-typing";
    typing.setAttribute("aria-label","MotoBot está escribiendo");
    typing.innerHTML = "<i></i><i></i><i></i>";
    chat.appendChild(typing);
    scrollChat();
    return typing;
  }

  function setWaiting(value){
    waiting = value;
    input.disabled = value;
    sendButton.disabled = value;
    quickActions.querySelectorAll("button").forEach(button => {
      button.disabled = value;
    });
  }

  function cartForRequest(){
    try{
      return window.MotomaniaCatalog?.readCart?.() || [];
    }catch{
      return [];
    }
  }

  function cartText(){
    const cart = cartForRequest();
    const products = window.MotomaniaCatalog?.products || [];
    if(!cart.length) return "Sin productos en el carrito.";
    return cart.map(item => {
      const product = products.find(entry => entry.id === item.id);
      if(!product) return "";
      return `${product.name}${item.size ? ` talla ${item.size}` : ""} x${item.qty}`;
    }).filter(Boolean).join(", ");
  }

  function updateAdvisorLinks(reason){
    const latestQuestion = [...conversation].reverse().find(message => message.role === "user")?.content || "Necesito asesoría.";
    document.querySelectorAll("[data-ai-phone]").forEach(link => {
      const advisor = link.dataset.aiAdvisor;
      const message = `Hola ${advisor}, MotoBot me recomendó continuar con un asesor.\n\nMi consulta: ${latestQuestion}\nMotivo: ${reason || "asesoría personalizada"}\nCarrito: ${cartText()}\n\n¿Me pueden ayudar?`;
      link.href = `https://wa.me/${link.dataset.aiPhone}?text=${encodeURIComponent(message)}`;
    });
  }

  function revealHandoff(reason,type){
    const wholesale = type === "wholesale";
    document.querySelectorAll("[data-ai-agent-group]").forEach(group => {
      group.hidden = group.dataset.aiAgentGroup !== (wholesale ? "wholesale" : "retail");
    });
    handoffHeading.textContent = wholesale
      ? "MotoBot recomienda atención de mayoreo"
      : "MotoBot recomienda atención humana";
    handoffDescription.textContent = wholesale
      ? "Elegí un asesor mayorista para preparar tu cotización."
      : "Elegí una asesora para continuar por WhatsApp.";
    activeHandoffReason = reason || "asesoría personalizada";
    updateAdvisorLinks(reason);
    handoff.hidden = false;
    window.requestAnimationFrame(() => {
      handoff.scrollIntoView({block:"nearest",behavior:"smooth"});
    });
  }

  function renderSuggestions(suggestions){
    quickActions.replaceChildren();
    if(!Array.isArray(suggestions) || !suggestions.length) return;
    suggestions.slice(0,3).forEach(suggestion => {
      if(typeof suggestion !== "string" || !suggestion.trim()) return;
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.aiMessage = suggestion.trim();
      button.textContent = suggestion.trim();
      quickActions.appendChild(button);
    });
  }

  async function askBot(text){
    const cleanText = String(text || "").trim();
    if(!cleanText || waiting) return;

    addMessage("user",cleanText);
    conversation.push({role:"user",content:cleanText});
    input.value = "";
    setWaiting(true);
    const typing = addTyping();

    try{
      const pageUrl = new URL(window.location.href);
      const response = await fetch("/api/chat",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          messages:conversation.slice(-12),
          cart:cartForRequest(),
          page:{
            path:pageUrl.pathname,
            productId:Number(pageUrl.searchParams.get("id")) || null
          }
        })
      });
      const data = await response.json().catch(() => ({}));
      if(!response.ok){
        const error = new Error(data.error || "No pude conectarme en este momento.");
        error.code = data.code || "";
        throw error;
      }

      const reply = String(data.reply || "¿Podés contarme un poco más?").trim();
      conversation.push({role:"assistant",content:reply});
      typing.remove();
      addMessage("bot",reply);
      renderSuggestions(data.suggestions);
      if(data.handoff === true){
        revealHandoff(data.handoffReason,data.handoffType);
      }
    }catch(error){
      typing.remove();
      const message = error.code === "AI_NOT_CONFIGURED"
        ? "MotoBot todavía no está conectado a la IA en este servidor. La configuración está lista, pero falta activar la clave privada."
        : "No pude responder ahora mismo. Probá de nuevo en unos segundos.";
      addMessage("bot",message,"ai-message-error");
    }finally{
      setWaiting(false);
      if(panel.classList.contains("open")) input.focus({preventScroll:true});
    }
  }

  toggle.addEventListener("click",() => setPanel(!panel.classList.contains("open")));
  closeButton.addEventListener("click",() => {
    setPanel(false);
    toggle.focus();
  });

  form.addEventListener("submit",event => {
    event.preventDefault();
    askBot(input.value);
  });

  quickActions.addEventListener("click",event => {
    const button = event.target.closest("[data-ai-message]");
    if(button) askBot(button.dataset.aiMessage);
  });

  document.addEventListener("click",event => {
    if(panel.classList.contains("open") && !widget.contains(event.target)){
      setPanel(false);
    }
  });

  document.addEventListener("keydown",event => {
    if(event.key === "Escape" && panel.classList.contains("open")){
      setPanel(false);
      toggle.focus();
    }
  });

  document.addEventListener("motomania:cart-open",() => setPanel(false));

  document.querySelectorAll("[data-ai-phone]").forEach(link => {
    link.addEventListener("click",() => updateAdvisorLinks(activeHandoffReason));
  });
})();
