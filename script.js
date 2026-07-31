if("scrollRestoration" in history) history.scrollRestoration = "manual";
const isPlainHomeVisit = !window.location.hash && !new URLSearchParams(window.location.search).has("cart");
const keepHomeAtTop = () => {
  if(isPlainHomeVisit) window.scrollTo({top:0,left:0,behavior:"auto"});
};
keepHomeAtTop();
window.addEventListener("pageshow",keepHomeAtTop);

const {
  products,
  money,
  unitPrice,
  priceTier,
  lineTotal,
  imageAt,
  productSize,
  cartKey,
  productQuantity,
  readCart:readStoredCart,
  saveCart:writeStoredCart
} = window.MotomaniaCatalog;

let cart = readStoredCart();
writeStoredCart(cart);
let activeFilter = "Todos";
let search = "";
let currentPage = 1;
const itemsPerPage = 4;
const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g,character => ({
  "&":"&amp;",
  "<":"&lt;",
  ">":"&gt;",
  '"':"&quot;",
  "'":"&#39;"
})[character]);

// Productos primero también en el orden real del documento.
const main = document.querySelector("main");
const productsSection = $("#productos");
const categoriesSection = $("#categorias");
const firstCommercialSection = categoriesSection || $("#compatibilidad");
if(main && productsSection && firstCommercialSection) main.insertBefore(productsSection,firstCommercialSection);

function renderProducts(){
  const visible = products.filter(product => {
    const matchesFilter = activeFilter === "Todos" ||
      (activeFilter === "Ofertas" ? product.promo : product.category === activeFilter);
    const searchable = [product.name,product.sku,product.category,product.description].join(" ").toLowerCase();
    return matchesFilter && searchable.includes(search.toLowerCase());
  });
  const pageCount = Math.max(1,Math.ceil(visible.length / itemsPerPage));
  currentPage = Math.min(currentPage,pageCount);
  const start = (currentPage - 1) * itemsPerPage;
  const pageProducts = visible.slice(start,start + itemsPerPage);

  $("#productGrid").innerHTML = pageProducts.map(product => {
    const cartQuantity = productQuantity(cart,product.id);
    const safeName = escapeHtml(product.name);
    const safeCategory = escapeHtml(product.category);
    const safeImage = escapeHtml(imageAt(product.image,700));
    const safeTag = escapeHtml(product.tag || "");
    const stockLabel = escapeHtml(product.stockStatus || "Disponible para cotizar");
    return `
    <article class="product-card${cartQuantity ? " is-in-cart" : ""}" data-product-id="${product.id}" tabindex="0" aria-label="Ver información de ${safeName}">
      <div class="product-image" data-category="${safeCategory}">
        <img src="${safeImage}" alt="${safeName}" loading="lazy" decoding="async" onerror="this.style.display='none'">
        ${product.tag ? `<span class="product-tag">${safeTag}</span>` : ""}
        ${Array.isArray(product.sizes) ? `
          <button class="quick-add choose-size" data-choose-size="${product.id}" type="button" aria-label="Agregar ${safeName} eligiendo talla">
            <span>+</span><b>Agregar</b>
          </button>` : cartQuantity ? `
          <div class="product-stepper" role="group" aria-label="Cantidad de ${safeName} en el carrito">
            <button data-product-decrease="${product.id}" type="button" aria-label="${cartQuantity === 1 ? `Quitar ${safeName} del carrito` : `Reducir cantidad de ${safeName}`}">&minus;</button>
            <span aria-live="polite">${cartQuantity}</span>
            <button data-product-increase="${product.id}" type="button" aria-label="Aumentar cantidad de ${safeName}">+</button>
          </div>` : `
          <button class="quick-add" data-add="${product.id}" type="button" aria-label="Agregar ${safeName}">
            <span>+</span><b>Agregar</b>
          </button>`}
      </div>
      <div class="product-info">
        <div class="product-meta-row"><small>${safeCategory.toUpperCase()}</small><span>VER PRODUCTO →</span></div>
        <h3>${safeName}</h3>
        <div class="product-price">
          <strong>${money(product.price)}</strong>
          ${product.old ? `<span class="old-price">${money(product.old)}</span>` : ""}
        </div>
        <span class="stock${cartQuantity ? " in-cart" : ""}"><i></i> ${cartQuantity ? `${cartQuantity} ${cartQuantity === 1 ? "unidad" : "unidades"} en tu carrito` : stockLabel}</span>
      </div>
    </article>`;
  }).join("");

  $("#emptyState").classList.toggle("show", visible.length === 0);
  renderPagination(visible.length);
  document.querySelectorAll("[data-choose-size]").forEach(button => {
    button.onclick = () => {
      window.location.href = `producto.html?id=${Number(button.dataset.chooseSize)}`;
    };
  });
  document.querySelectorAll("[data-add]").forEach(button => {
    button.onclick = () => {
      const product = products.find(item => item.id === Number(button.dataset.add));
      if(!product) return;
      if(Array.isArray(product.sizes)){
        window.location.href = `producto.html?id=${product.id}`;
        return;
      }
      addToCart(product.id);
    };
  });
  document.querySelectorAll("#productGrid [data-product-decrease]").forEach(button => {
    button.onclick = () => changeProductQty(Number(button.dataset.productDecrease),-1);
  });
  document.querySelectorAll("#productGrid [data-product-increase]").forEach(button => {
    button.onclick = () => changeProductQty(Number(button.dataset.productIncrease),1);
  });
  document.querySelectorAll("#productGrid .product-card").forEach(card => {
    card.onclick = event => {
      if(event.target.closest("button")) return;
      window.location.href = `producto.html?id=${Number(card.dataset.productId)}`;
    };
    card.onkeydown = event => {
      if((event.key === "Enter" || event.key === " ") && event.target === card){
        event.preventDefault();
        window.location.href = `producto.html?id=${Number(card.dataset.productId)}`;
      }
    };
  });
}

function renderPagination(totalItems){
  const pageCount = Math.ceil(totalItems / itemsPerPage);
  const pagination = $("#pagination");
  if(pageCount <= 1){
    pagination.innerHTML = "";
    pagination.style.display = "none";
    return;
  }
  pagination.style.display = "flex";
  const pageRadius = window.matchMedia("(max-width:700px)").matches ? 1 : 2;
  const visiblePageCount = pageRadius * 2 + 1;
  let rangeStart = Math.max(1,currentPage - pageRadius);
  let rangeEnd = Math.min(pageCount,currentPage + pageRadius);
  if(currentPage <= pageRadius + 1) rangeEnd = Math.min(pageCount,visiblePageCount);
  if(currentPage >= pageCount - pageRadius) rangeStart = Math.max(1,pageCount - visiblePageCount + 1);
  const pageNumbers = new Set([1,pageCount]);
  for(let page = rangeStart;page <= rangeEnd;page += 1) pageNumbers.add(page);
  const orderedPages = [...pageNumbers].sort((a,b) => a - b);
  let previousPage = 0;
  const pageButtons = orderedPages.map(page => {
    const gap = page - previousPage > 1 ? `<span class="page-ellipsis" aria-hidden="true">…</span>` : "";
    previousPage = page;
    return `${gap}<button class="${page === currentPage ? "active" : ""}" data-page="${page}" type="button" aria-label="Ir a la página ${page}" aria-current="${page === currentPage ? "page" : "false"}">${page}</button>`;
  }).join("");
  pagination.innerHTML = `<button class="page-arrow" data-page="${currentPage - 1}" type="button" ${currentPage === 1 ? "disabled" : ""} aria-label="Página anterior">←</button>${pageButtons}<button class="page-arrow" data-page="${currentPage + 1}" type="button" ${currentPage === pageCount ? "disabled" : ""} aria-label="Página siguiente">→</button>`;
  pagination.querySelectorAll("[data-page]").forEach(button => {
    button.onclick = () => {
      const nextPage = Number(button.dataset.page);
      if(nextPage < 1 || nextPage > pageCount || nextPage === currentPage) return;
      currentPage = nextPage;
      renderProducts();
      $("#productos").scrollIntoView({behavior:"smooth"});
    };
  });
}

function addToCart(id,quantity=1,size=""){
  const product = products.find(entry => entry.id === id);
  if(!product) return;
  const normalizedSize = productSize(product,size);
  if(Array.isArray(product.sizes) && !normalizedSize){
    window.location.href = `producto.html?id=${product.id}`;
    return;
  }
  const item = cart.find(entry => entry.id === id && String(entry.size || "") === normalizedSize);
  if(item){
    item.qty += quantity;
  }else{
    cart.push(normalizedSize ? {id,qty:quantity,size:normalizedSize} : {id,qty:quantity});
  }
  saveCart();
  showToast();
}

function removeCartLine(key){
  cart = cart.filter(item => cartKey(item) !== key);
  saveCart();
}

function changeCartLine(key,delta){
  const item = cart.find(entry => cartKey(entry) === key);
  if(!item) return;
  item.qty += delta;
  if(item.qty <= 0) cart = cart.filter(entry => cartKey(entry) !== key);
  saveCart();
}

function changeProductQty(id,delta){
  const item = cart.find(entry => entry.id === id);
  if(!item){
    if(delta > 0) addToCart(id);
    return;
  }
  changeCartLine(cartKey(item),delta);
}

function saveCart(){
  writeStoredCart(cart);
  renderCart();
  renderProducts();
}

function renderCart(){
  const count = cart.reduce((sum,item) => sum + item.qty,0);
  const cartCount = $("#cartCount");
  const previousCount = Number(cartCount.dataset.count || 0);
  const itemLabel = `${count} ${count === 1 ? "producto" : "productos"}`;
  cartCount.textContent = count > 99 ? "99+" : count;
  cartCount.dataset.count = count;
  cartCount.setAttribute("aria-label", `${itemLabel} en el carrito`);
  $("#cartOpen").setAttribute("aria-label", `Abrir carrito, ${itemLabel}`);
  $("#cartDrawerCount").textContent = itemLabel.toUpperCase();
  $("#cartOpen").classList.toggle("has-items",count > 0);
  if(cartCount.dataset.ready && previousCount !== count){
    cartCount.classList.remove("is-updating");
    void cartCount.offsetWidth;
    cartCount.classList.add("is-updating");
  }
  cartCount.dataset.ready = "true";

  $("#cartItems").innerHTML = cart.map(item => {
    const product = products.find(entry => entry.id === item.id);
    const pricingQuantity = productQuantity(cart,product.id);
    const currentUnitPrice = unitPrice(product,pricingQuantity);
    const itemKey = cartKey(item);
    const safeName = escapeHtml(product.name);
    const safeCategory = escapeHtml(product.category);
    const safeImage = escapeHtml(imageAt(product.image,280));
    const safeItemKey = escapeHtml(itemKey);
    const safeSize = escapeHtml(item.size || "");
    const sizeLabel = Array.isArray(product.sizes)
      ? `<span class="cart-size${item.size ? "" : " pending"}">${item.size ? `TALLA ${safeSize}` : "TALLA POR CONFIRMAR"}</span>`
      : "";
    const decreaseLabel = item.qty === 1
      ? `Quitar ${safeName}${item.size ? ` talla ${safeSize}` : ""} del carrito`
      : `Reducir cantidad de ${safeName}${item.size ? ` talla ${safeSize}` : ""}`;
    return `<div class="cart-row">
      <img src="${safeImage}" alt="${safeName}" onerror="this.style.visibility='hidden'">
      <div class="cart-product-info">
        <small>${safeCategory}</small>
        <h3>${safeName}</h3>
        ${sizeLabel}
        <strong>${money(currentUnitPrice * item.qty)}</strong>
        <span class="cart-price-tier">${priceTier(pricingQuantity)} · ${money(currentUnitPrice)} C/U</span>
        <div class="qty-block">
          <span class="qty-label">CANTIDAD</span>
          <div class="qty-control" role="group" aria-label="Cantidad de ${safeName}${item.size ? ` talla ${safeSize}` : ""}">
            <button class="qty-button qty-decrease" data-cart-decrease="${safeItemKey}" type="button" aria-label="${decreaseLabel}">&minus;</button>
            <span class="qty-value" aria-live="polite">${item.qty}</span>
            <button class="qty-button qty-increase" data-cart-increase="${safeItemKey}" type="button" aria-label="Aumentar cantidad de ${safeName}${item.size ? ` talla ${safeSize}` : ""}">+</button>
          </div>
        </div>
      </div>
      <button class="remove-item" data-cart-remove="${safeItemKey}" type="button">Quitar</button>
    </div>`;
  }).join("");

  const total = cart.reduce((sum,item) => {
    const product = products.find(entry => entry.id === item.id);
    const pricingQuantity = productQuantity(cart,product.id);
    return sum + unitPrice(product,pricingQuantity) * item.qty;
  },0);

  $("#cartTotal").textContent = money(total);
  $("#cartEmpty").style.display = cart.length ? "none" : "block";
  $("#cartFooter").classList.toggle("visible",Boolean(cart.length));
  const suggestions = products.filter(product => !cart.some(item => item.id === product.id)).slice(0,2);
  $("#cartSuggestions").innerHTML = suggestions.map(product => {
    const safeName = escapeHtml(product.name);
    return `<article class="suggestion-row"><img src="${escapeHtml(imageAt(product.image,180))}" alt="" onerror="this.style.visibility='hidden'"><span><strong>${safeName}</strong><small>${money(product.price)}</small></span><button data-suggest-add="${product.id}" type="button" aria-label="${Array.isArray(product.sizes) ? `Elegir talla de ${safeName}` : `Agregar ${safeName}`}">+</button></article>`;
  }).join("");
  $("#cartSuggestionsWrap").style.display = suggestions.length ? "block" : "none";
  document.querySelectorAll("[data-cart-remove]").forEach(button => button.onclick = () => removeCartLine(button.dataset.cartRemove));
  document.querySelectorAll("[data-cart-decrease]").forEach(button => button.onclick = () => changeCartLine(button.dataset.cartDecrease,-1));
  document.querySelectorAll("[data-cart-increase]").forEach(button => button.onclick = () => changeCartLine(button.dataset.cartIncrease,1));
  document.querySelectorAll("[data-suggest-add]").forEach(button => button.onclick = () => addToCart(Number(button.dataset.suggestAdd)));
}

function openCart(){
  document.dispatchEvent(new CustomEvent("motomania:cart-open"));
  $("#cartDrawer").classList.add("open");
  $("#overlay").classList.add("open");
  $("#cartDrawer").setAttribute("aria-hidden","false");
  document.body.classList.add("locked");
  setTimeout(() => $("#cartClose").focus(),150);
}

function closeCart(returnFocus=true){
  $("#cartDrawer").classList.remove("open");
  $("#overlay").classList.remove("open");
  $("#cartDrawer").setAttribute("aria-hidden","true");
  document.body.classList.remove("locked");
  if(returnFocus) $("#cartOpen").focus();
}

function showToast(){
  const toast = $("#toast");
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"),1800);
}

function selectFilter(filter){
  activeFilter = filter;
  search = "";
  currentPage = 1;
  $("#searchInput").value = "";
  $("#mobileSearch").value = "";
  document.querySelectorAll("#filters button").forEach(button => {
    const selected = button.dataset.filter === activeFilter;
    button.classList.toggle("active",selected);
    button.setAttribute("aria-pressed",String(selected));
  });
  renderProducts();
}

document.querySelectorAll("[data-filter]").forEach(button => button.addEventListener("click",() => {
  selectFilter(button.dataset.filter);
  $("#productos").scrollIntoView({behavior:"smooth"});
}));

function handleSearch(value){
  search = value;
  activeFilter = "Todos";
  currentPage = 1;
  document.querySelectorAll("#filters button").forEach(button => {
    const selected = button.dataset.filter === "Todos";
    button.classList.toggle("active",selected);
    button.setAttribute("aria-pressed",String(selected));
  });
  renderProducts();
}

$("#searchToggle").onclick = () => {
  handleSearch($("#searchInput").value);
  $("#productos").scrollIntoView({behavior:"smooth"});
};
$("#searchClose").onclick = () => {};
$("#searchInput").oninput = event => handleSearch(event.target.value);
$("#searchInput").onkeydown = event => {
  if(event.key === "Enter") $("#productos").scrollIntoView({behavior:"smooth"});
};
$("#mobileSearch").oninput = event => handleSearch(event.target.value);

function positionMobileNav(){
  const mobileNav = $("#mobileNav");
  const headerBottom = Math.max(0,Math.round(document.querySelector(".header").getBoundingClientRect().bottom));
  mobileNav.style.top = `${headerBottom}px`;
  mobileNav.style.maxHeight = `calc(100dvh - ${headerBottom}px)`;
}

$("#menuToggle").onclick = () => {
  const mobileNav = $("#mobileNav");
  const willOpen = !mobileNav.classList.contains("open");
  if(willOpen) positionMobileNav();
  const open = mobileNav.classList.toggle("open");
  $("#menuToggle").setAttribute("aria-expanded",String(open));
};
window.addEventListener("resize",() => {
  if($("#mobileNav").classList.contains("open")) positionMobileNav();
});
window.addEventListener("scroll",() => {
  if($("#mobileNav").classList.contains("open")) positionMobileNav();
},{passive:true});
document.querySelectorAll("#mobileNav a").forEach(link => link.onclick = () => {
  $("#mobileNav").classList.remove("open");
  $("#menuToggle").setAttribute("aria-expanded","false");
});
document.addEventListener("click",event => {
  const mobileNav = $("#mobileNav");
  const menuToggle = $("#menuToggle");
  if(mobileNav.classList.contains("open") && !mobileNav.contains(event.target) && !menuToggle.contains(event.target)){
    mobileNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded","false");
  }
});

$("#cartOpen").onclick = openCart;
$("#cartClose").onclick = () => closeCart();
$("#overlay").onclick = () => closeCart();
document.addEventListener("keydown",event => {
  if(event.key === "Escape"){
    closeCart(false);
    $("#mobileNav").classList.remove("open");
  }
});

$("#checkout").onclick = () => {
  const lines = cart.map(item => {
    const product = products.find(entry => entry.id === item.id);
    const pricingQuantity = productQuantity(cart,product.id);
    const currentUnitPrice = unitPrice(product,pricingQuantity);
    const sizeText = Array.isArray(product.sizes)
      ? ` · Talla ${item.size || "por confirmar"}`
      : "";
    return `• ${product.name}${sizeText} · x${item.qty} — ${money(currentUnitPrice * item.qty)} (${priceTier(pricingQuantity).toLowerCase()}, ${money(currentUnitPrice)} c/u)`;
  });
  const total = cart.reduce((sum,item) => {
    const product = products.find(entry => entry.id === item.id);
    const pricingQuantity = productQuantity(cart,product.id);
    return sum + unitPrice(product,pricingQuantity) * item.qty;
  },0);
  const text = `Hola Motomanía, quiero cotizar este pedido:\n\nProductos solicitados:\n${lines.join("\n")}\n\nSubtotal: ${money(total)}\n\n¿Me confirman disponibilidad y cómo puedo realizar la compra?`;
  window.open(`https://wa.me/50488126870?text=${encodeURIComponent(text)}`,"_blank","noopener");
};

$("#bikeFinderForm").addEventListener("submit",event => {
  event.preventDefault();
  const brand = $("#bikeBrand").value;
  const model = $("#bikeModel").value.trim();
  const year = $("#bikeYear").value;
  const need = $("#bikeNeed").value;
  if(!brand || !model || !year || !need){
    $("#bikeFinderError").textContent = "Completá todos los datos de tu moto.";
    return;
  }
  $("#bikeFinderError").textContent = "";
  const text = `Hola Motomanía, necesito ayuda para encontrar productos compatibles con mi moto:\n\nMarca: ${brand}\nModelo: ${model}\nAño: ${year}\nBusco: ${need}\n\n¿Me pueden recomendar opciones disponibles?`;
  window.open(`https://wa.me/50488126870?text=${encodeURIComponent(text)}`,"_blank","noopener");
});

$("#wholesaleForm").addEventListener("submit",event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const advisorSelect = $("#wholesaleAdvisor");
  const advisor = advisorSelect.selectedOptions[0].dataset.advisorName;
  const details = String(data.get("details") || "").trim();
  const text = `Hola ${advisor}, quiero solicitar una cotización mayorista en Motomanía.

DATOS DEL CLIENTE
Nombre: ${data.get("name")}
Negocio: ${data.get("business")}
Ciudad: ${data.get("city")}
Teléfono / WhatsApp: ${data.get("phone")}

SOLICITUD
Productos de interés: ${data.get("products")}
Cantidad aproximada: ${data.get("quantity")}
${details ? `Detalle: ${details}` : "Detalle: Sin información adicional"}

Solicitud enviada desde el formulario mayorista de la página web.`;
  $("#wholesaleFormStatus").textContent = `Listo, ${data.get("name")}. Abrimos WhatsApp para enviar tu solicitud.`;
  window.open(`https://wa.me/${advisorSelect.value}?text=${encodeURIComponent(text)}`,"_blank","noopener");
});

$("#year").textContent = new Date().getFullYear();

document.querySelectorAll("#filters button").forEach((button,index) => {
  button.setAttribute("aria-pressed",String(index === 0));
});
renderProducts();
renderCart();

const pageUrl = new URL(window.location.href);
if(pageUrl.searchParams.get("cart") === "open"){
  pageUrl.searchParams.delete("cart");
  openCart();
  history.replaceState(null,"",`${pageUrl.pathname}${pageUrl.search}${pageUrl.hash}`);
}
