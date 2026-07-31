(() => {
  const {
    products,
    money,
    unitPrice,
    priceTier,
    lineTotal,
    imageAt,
    productSize,
    productQuantity,
    readCart,
    saveCart
  } = window.MotomaniaCatalog;

  const $ = selector => document.querySelector(selector);
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g,character => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  })[character]);
  const productId = Number(new URLSearchParams(window.location.search).get("id"));
  const product = Number.isInteger(productId) ? products.find(item => item.id === productId) : null;
  const tierQuantities = {regular:1,duo:2,wholesale:10};
  let selectedQuantity = 1;
  let selectedSize = "";
  const isHelmet = Array.isArray(product?.sizes);

  function updateCartCount(){
    const count = readCart().reduce((sum,item) => sum + item.qty,0);
    const badge = $("#productPageCartCount");
    badge.textContent = count > 99 ? "99+" : count;
    $("#productCartLink").classList.toggle("has-items",count > 0);
    $("#productCartLink").setAttribute("aria-label",`Ver carrito, ${count} ${count === 1 ? "producto" : "productos"}`);
  }

  function updateTier(tier){
    selectedQuantity = tierQuantities[tier] || 1;
    document.querySelectorAll('input[name="productTier"]').forEach(input => {
      input.closest(".product-page-price").classList.toggle("active",input.checked);
    });
    const sizeText = selectedSize ? ` · TALLA ${selectedSize}` : "";
    const sizePending = isHelmet && !selectedSize;
    $("#productPageQuantity").textContent = `${selectedQuantity} ${selectedQuantity === 1 ? "UNIDAD" : "UNIDADES"}${sizePending ? " · ELEGÍ TALLA" : sizeText}`;
    $("#productPageAdd").disabled = sizePending;
    $("#productPageAdd").textContent = sizePending
      ? "ELEGÍ UNA TALLA PARA CONTINUAR"
      : `AGREGAR ${selectedQuantity} ${selectedQuantity === 1 ? "UNIDAD" : "UNIDADES"}${sizeText} · ${money(lineTotal(product,selectedQuantity))} →`;
    const whatsappText = `Hola Motomanía, quiero información sobre ${product.name}${selectedSize ? ` en talla ${selectedSize}` : ""}. ¿Me confirman disponibilidad, opciones y precio?`;
    $("#productPageWhatsapp").href = `https://wa.me/50488126870?text=${encodeURIComponent(whatsappText)}`;
  }

  function addSelectedProduct(){
    if(isHelmet && !selectedSize){
      $("#productPageStatus").textContent = `Elegí una talla ${product.sizes.join(", ")} antes de agregar el casco.`;
      document.querySelector('input[name="productSize"]')?.focus();
      return;
    }
    const cart = readCart();
    const size = productSize(product,selectedSize);
    const existing = cart.find(item => item.id === product.id && String(item.size || "") === size);
    if(existing){
      existing.qty += selectedQuantity;
    }else{
      cart.push(size ? {id:product.id,qty:selectedQuantity,size} : {id:product.id,qty:selectedQuantity});
    }
    saveCart(cart);
    updateCartCount();
    const finalQuantity = productQuantity(cart,product.id);
    const finalUnitPrice = unitPrice(product,finalQuantity);
    const sizeStatus = isHelmet ? ` en talla ${selectedSize}` : "";
    $("#productPageStatus").textContent = `✓ Agregaste ${selectedQuantity} ${selectedQuantity === 1 ? "unidad" : "unidades"}${sizeStatus}. Ahora tenés ${finalQuantity} en el carrito con ${priceTier(finalQuantity).toLowerCase()} de ${money(finalUnitPrice)} c/u.`;
    $("#productPageAdd").classList.remove("added");
    void $("#productPageAdd").offsetWidth;
    $("#productPageAdd").classList.add("added");
  }

  function renderRelated(){
    const related = products
      .filter(item => item.id !== product.id)
      .sort((a,b) => Number(b.category === product.category) - Number(a.category === product.category))
      .slice(0,3);
    $("#relatedGrid").innerHTML = related.map(item => `
      <a class="related-card" href="producto.html?id=${item.id}">
        <div><img src="${escapeHtml(imageAt(item.image,600))}" alt="${escapeHtml(item.name)}" loading="lazy" decoding="async" onerror="this.hidden=true">${item.tag ? `<span>${escapeHtml(item.tag)}</span>` : ""}</div>
        <small>${escapeHtml(item.category.toUpperCase())}</small>
        <h3>${escapeHtml(item.name)}</h3>
        <strong>${money(item.price)}</strong>
      </a>`).join("");
    $("#relatedSection").hidden = false;
  }

  if(!product){
    $("#productNotFound").hidden = false;
    document.title = "Producto no encontrado | Motomanía Honduras";
    updateCartCount();
    return;
  }

  document.title = `${product.name} | Motomanía Honduras`;
  const descriptionMeta = document.querySelector('meta[name="description"]');
  if(descriptionMeta) descriptionMeta.content = `${product.name}: precios regular, dúo y mayorista en Motomanía Honduras.`;

  $("#productBreadcrumb").textContent = product.name;
  $("#productPageCategory").textContent = product.category.toUpperCase();
  $("#productPageTitle").textContent = product.name;
  $("#productPageDescription").textContent = product.description;
  const productImage = $("#productPageImage");
  productImage.alt = product.name;
  productImage.onerror = () => { productImage.hidden = true; };
  productImage.onload = () => { productImage.hidden = false; };
  productImage.src = imageAt(product.image,1200);

  const tag = $("#productPageTag");
  tag.textContent = product.tag || "";
  tag.hidden = !product.tag;

  $("#pageRegularPrice").textContent = `${money(product.price)} C/U`;
  $("#pageDuoPrice").textContent = `${money(product.duo)} C/U`;
  $("#pageWholesalePrice").textContent = `${money(product.wholesale)} C/U`;
  $("#pageRegularTotal").textContent = `1 unidad · Total ${money(product.price)}`;
  $("#pageDuoTotal").textContent = `2 unidades · Total ${money(product.duo * 2)}`;
  $("#pageWholesaleTotal").textContent = `10 unidades · Total ${money(product.wholesale * 10)}`;

  document.querySelectorAll('input[name="productTier"]').forEach(input => {
    input.onchange = () => updateTier(input.value);
  });
  if(isHelmet){
    $("#productSizePicker").hidden = false;
    $("#productSizeOptions").replaceChildren(...product.sizes.map(size => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      const text = document.createElement("span");
      input.type = "radio";
      input.name = "productSize";
      input.value = size;
      text.textContent = size;
      label.append(input,text);
      return label;
    }));
    document.querySelectorAll('input[name="productSize"]').forEach(input => {
      input.onchange = () => {
        selectedSize = productSize(product,input.value);
        $("#productPageStatus").textContent = "";
        const selectedTier = document.querySelector('input[name="productTier"]:checked')?.value || "regular";
        updateTier(selectedTier);
      };
    });
  }
  $("#productPageAdd").onclick = addSelectedProduct;

  $("#productDetail").hidden = false;
  updateTier("regular");
  updateCartCount();
  renderRelated();
  window.addEventListener("storage",updateCartCount);
})();
