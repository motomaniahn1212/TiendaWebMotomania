(() => {
  const fallbackProducts = [
    {id:1,name:"Casco Apex GT",category:"Cascos",sizes:["M","L","XL"],price:3495,duo:3295,wholesale:2995,old:3895,promo:true,tag:"OFERTA",description:"Casco para uso diario y recorridos largos. Consultá colores, tallas y disponibilidad con uno de nuestros asesores.",image:"https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?auto=format&fit=crop&w=1200&q=88"},
    {id:2,name:"Casco Urban Jet",category:"Cascos",sizes:["M","L","XL"],price:2195,duo:2045,wholesale:1795,tag:"NUEVO",description:"Opción práctica para recorridos urbanos. La talla, el color y la existencia se confirman antes de finalizar el pedido.",image:"https://images.unsplash.com/photo-1558980394-0c7c9299fe96?auto=format&fit=crop&w=1200&q=88"},
    {id:3,name:"Guantes Street Pro",category:"Guantes",price:895,duo:825,wholesale:695,old:1095,promo:true,tag:"-18%",description:"Guantes pensados para mejorar el agarre y la protección durante tus recorridos. Consultá las tallas disponibles.",image:"https://images.unsplash.com/photo-1570464197285-9949814674a7?auto=format&fit=crop&w=1200&q=88"},
    {id:4,name:"Intercom Rider X2",category:"Accesorios",price:1595,duo:1495,wholesale:1295,tag:"TOP RATED",description:"Accesorio de comunicación para acompañar tus rutas. Un asesor confirmará compatibilidad y existencia.",image:"https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1200&q=88"},
    {id:5,name:"Casco Carbon RS",category:"Cascos",sizes:["M","L","XL"],price:4295,duo:3995,wholesale:3495,tag:"PREMIUM",description:"Casco de línea premium para quienes buscan protección y estilo. Consultá tallas, colores y disponibilidad.",image:"https://images.unsplash.com/photo-1558981359-219d6364c9c8?auto=format&fit=crop&w=1200&q=88"},
    {id:6,name:"Guantes Aero Mesh",category:"Guantes",price:695,duo:645,wholesale:525,tag:"NUEVO",description:"Guantes ligeros para el uso cotidiano. La talla y la existencia se confirman directamente por WhatsApp.",image:"https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1200&q=88"},
    {id:7,name:"Mochila Rider 22L",category:"Accesorios",price:1295,duo:1195,wholesale:995,description:"Mochila para llevar tus artículos esenciales durante la ruta. Consultá disponibilidad y detalles con un asesor.",image:"https://images.unsplash.com/photo-1528701800489-20be3c27f56b?auto=format&fit=crop&w=1200&q=88"},
    {id:8,name:"Luz LED NightBeam",category:"Accesorios",price:775,duo:715,wholesale:595,description:"Iluminación auxiliar para tu moto. Antes de comprar, confirmamos compatibilidad, instalación y existencia.",image:"https://images.unsplash.com/photo-1558981285-6f0c94958bb6?auto=format&fit=crop&w=1200&q=88"}
  ];
  const injectedProducts = window.__MOTOMANIA_PRODUCTS__;
  const products = Array.isArray(injectedProducts) && injectedProducts.length
    ? injectedProducts
    : fallbackProducts;
  try{ delete window.__MOTOMANIA_PRODUCTS__; }catch{}

  const money = value => `L ${Number(value).toLocaleString("es-HN")}`;
  const unitPrice = (product,quantity) => quantity >= 10 ? product.wholesale : quantity >= 2 ? product.duo : product.price;
  const priceTier = quantity => quantity >= 10 ? "PRECIO MAYORISTA" : quantity >= 2 ? "PRECIO DÚO" : "PRECIO REGULAR";
  const lineTotal = (product,quantity) => unitPrice(product,quantity) * quantity;
  const imageAt = (source,width) => String(source).replace(/([?&])w=\d+/,`$1w=${width}`);
  const helmetSizes = ["M","L","XL"];
  const productSize = (product,size) => {
    if(!Array.isArray(product?.sizes)) return "";
    const normalizedSize = String(size || "").toUpperCase();
    return product.sizes.includes(normalizedSize) ? normalizedSize : "";
  };
  const cartKey = item => `${Number(item.id)}:${String(item.size || "")}`;
  const productQuantity = (cart,id) => cart
    .filter(item => item.id === id)
    .reduce((sum,item) => sum + item.qty,0);

  function readCart(){
    let storedCart = [];
    try{
      const parsedCart = JSON.parse(localStorage.getItem("motomania-cart-v2") || "[]");
      if(Array.isArray(parsedCart)) storedCart = parsedCart;
    }catch{
      storedCart = [];
    }
    return storedCart.reduce((clean,item) => {
      const id = Number(item.id);
      const qty = Math.max(1,Math.floor(Number(item.qty) || 1));
      const product = products.find(entry => entry.id === id);
      if(!product) return clean;
      const size = productSize(product,item.size);
      const existing = clean.find(entry => entry.id === id && String(entry.size || "") === size);
      if(existing){
        existing.qty += qty;
      }else{
        clean.push(size ? {id,qty,size} : {id,qty});
      }
      return clean;
    },[]);
  }

  function saveCart(cart){
    localStorage.setItem("motomania-cart-v2",JSON.stringify(cart));
  }

  window.MotomaniaCatalog = {
    products,
    money,
    unitPrice,
    priceTier,
    lineTotal,
    imageAt,
    helmetSizes,
    productSize,
    cartKey,
    productQuantity,
    readCart,
    saveCart
  };
})();
