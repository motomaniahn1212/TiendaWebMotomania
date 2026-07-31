const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const os = require("node:os");
const { DatabaseSync } = require("node:sqlite");

const ROOT = __dirname;
const CATALOG_DATABASE_PATH = path.join(ROOT,".data","motomania-dev.sqlite");
const MAX_BODY_BYTES = 24 * 1024;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 18;
const rateBuckets = new Map();

function loadLocalEnvironment(){
  const envPath = path.join(ROOT,".env");
  if(!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath,"utf8").split(/\r?\n/);
  lines.forEach(line => {
    const cleanLine = line.trim();
    if(!cleanLine || cleanLine.startsWith("#")) return;
    const separator = cleanLine.indexOf("=");
    if(separator < 1) return;
    const key = cleanLine.slice(0,separator).trim();
    let value = cleanLine.slice(separator + 1).trim();
    if((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))){
      value = value.slice(1,-1);
    }
    if(!process.env[key]) process.env[key] = value;
  });
}

loadLocalEnvironment();

const PORT = Math.max(1,Math.min(65535,Number(process.env.PORT) || 8765));
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-5.6-luna";

function loadCatalog(){
  if(fs.existsSync(CATALOG_DATABASE_PATH)){
    const database = new DatabaseSync(CATALOG_DATABASE_PATH,{readOnly:true});
    try{
      return database.prepare(`
        SELECT
          id,
          sku,
          name,
          category,
          sizes_json,
          price,
          duo,
          wholesale,
          old_price,
          promo,
          tag,
          description,
          image,
          stock_status
        FROM products
        ORDER BY id
      `).all().map(row => {
        const sizes = JSON.parse(String(row.sizes_json || "[]"));
        const product = {
          id:Number(row.id),
          sku:String(row.sku || ""),
          name:String(row.name || ""),
          category:String(row.category || "Accesorios"),
          price:Number(row.price),
          duo:Number(row.duo),
          wholesale:Number(row.wholesale),
          old:row.old_price == null ? null : Number(row.old_price),
          promo:Boolean(row.promo),
          tag:String(row.tag || ""),
          description:String(row.description || ""),
          image:String(row.image || ""),
          stockStatus:String(row.stock_status || "Disponible para cotizar")
        };
        if(Array.isArray(sizes) && sizes.length) product.sizes = sizes;
        return product;
      });
    }finally{
      database.close();
    }
  }

  const source = fs.readFileSync(path.join(ROOT,"catalog.js"),"utf8");
  const sandbox = {
    window:{},
    localStorage:{
      getItem:() => null,
      setItem:() => {}
    }
  };
  vm.runInNewContext(source,sandbox,{filename:"catalog.js",timeout:1000});
  return sandbox.window.MotomaniaCatalog.products;
}

const products = loadCatalog();
const catalogSource = fs.existsSync(CATALOG_DATABASE_PATH) ? "sqlite-dev" : "demo";
const productById = new Map(products.map(product => [product.id,product]));

const catalogContext = products.map(product => {
  const sizes = Array.isArray(product.sizes) ? ` | tallas: ${product.sizes.join(", ")}` : "";
  return `- ID ${product.id}: ${product.name} | ${product.category} | regular L ${product.price.toLocaleString("es-HN")} c/u | dúo desde 2: L ${product.duo.toLocaleString("es-HN")} c/u | mayorista desde 10: L ${product.wholesale.toLocaleString("es-HN")} c/u${sizes} | ${product.description}`;
}).join("\n");

const baseInstructions = `
Sos MotoBot, el asistente virtual de Motomanía Honduras, una tienda de cascos, protección, accesorios y repuestos para moto.

OBJETIVO
- Ayudá primero dentro del chat. Respondé en español hondureño natural, amable y directo.
- Usá respuestas breves: idealmente entre 25 y 80 palabras.
- Hacé una sola pregunta clara cuando falte información.
- Para precios y nombres exactos usá únicamente el catálogo proporcionado.
- El precio regular aplica a 1 unidad del mismo producto, el precio dúo desde 2 y el mayorista desde 10.
- Nunca inventés existencias, colores, instalación ni compatibilidad. La existencia real siempre debe confirmarse.
- No pidás contraseñas, tarjetas, identidad, documentos ni otros datos sensibles.
- No escribás números telefónicos, enlaces ni nombres de asesoras. La interfaz los mostrará solo cuando corresponda.

CUÁNDO RECOMENDAR A UNA PERSONA
Marcá handoff=true solamente cuando el cliente:
1. quiera confirmar existencia, talla o color para comprar;
2. quiera finalizar o pagar una compra;
3. necesite confirmar compatibilidad o instalación para una moto específica;
4. solicite una cotización mayorista;
5. tenga un reclamo, devolución o problema con un pedido;
6. pida explícitamente hablar por WhatsApp o con una persona.
Antes de ese momento, seguí ayudando con handoff=false.

TIENDA
- Dirección: 1 y 2 calle, 7 avenida, Barrio El Centro, dentro del edificio Trejo Merlo, frente a Vogue, Honduras.
- Horario: lunes a viernes 8:00 am–5:00 pm; sábado 8:00 am–3:00 pm; domingo 8:30 am–3:00 pm.
- Hay envíos nacionales. El costo y tiempo se confirman con una asesora.

CATÁLOGO VIGENTE
${catalogContext}
`.trim();

const outputSchema = {
  type:"json_schema",
  name:"motomania_chat_reply",
  strict:true,
  schema:{
    type:"object",
    properties:{
      reply:{type:"string"},
      handoff:{type:"boolean"},
      handoff_reason:{
        type:"string",
        enum:["none","stock","purchase","compatibility","wholesale","human","support"]
      },
      suggestions:{
        type:"array",
        items:{type:"string"},
        maxItems:3
      }
    },
    required:["reply","handoff","handoff_reason","suggestions"],
    additionalProperties:false
  }
};

const handoffLabels = {
  none:"asesoría personalizada",
  stock:"confirmar existencia, talla o color",
  purchase:"finalizar la compra",
  compatibility:"confirmar compatibilidad o instalación",
  wholesale:"preparar una cotización mayorista",
  human:"atención personalizada",
  support:"resolver un caso de servicio"
};

function jsonResponse(response,status,payload){
  const body = JSON.stringify(payload);
  response.writeHead(status,{
    "Content-Type":"application/json; charset=utf-8",
    "Content-Length":Buffer.byteLength(body),
    "Cache-Control":"no-store",
    "X-Content-Type-Options":"nosniff"
  });
  response.end(body);
}

function clientAddress(request){
  return String(request.socket.remoteAddress || "unknown").replace(/^::ffff:/,"");
}

function allowedByRateLimit(request){
  const key = clientAddress(request);
  const now = Date.now();
  const recent = (rateBuckets.get(key) || []).filter(timestamp => now - timestamp < RATE_WINDOW_MS);
  if(recent.length >= RATE_MAX_REQUESTS){
    rateBuckets.set(key,recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(key,recent);
  return true;
}

setInterval(() => {
  const now = Date.now();
  rateBuckets.forEach((timestamps,key) => {
    const recent = timestamps.filter(timestamp => now - timestamp < RATE_WINDOW_MS);
    if(recent.length) rateBuckets.set(key,recent);
    else rateBuckets.delete(key);
  });
},RATE_WINDOW_MS).unref();

function readJsonBody(request){
  return new Promise((resolve,reject) => {
    const chunks = [];
    let size = 0;
    let finished = false;

    request.on("data",chunk => {
      if(finished) return;
      size += chunk.length;
      if(size > MAX_BODY_BYTES){
        finished = true;
        reject(Object.assign(new Error("BODY_TOO_LARGE"),{status:413}));
        return;
      }
      chunks.push(chunk);
    });

    request.on("end",() => {
      if(finished) return;
      try{
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      }catch{
        reject(Object.assign(new Error("INVALID_JSON"),{status:400}));
      }
    });

    request.on("error",reject);
  });
}

function normalizeMessages(value){
  if(!Array.isArray(value)) return [];
  return value
    .filter(message => message && (message.role === "user" || message.role === "assistant"))
    .map(message => ({
      role:message.role,
      content:String(message.content || "").trim().slice(0,600)
    }))
    .filter(message => message.content)
    .slice(-12);
}

function normalizedCart(value){
  if(!Array.isArray(value)) return [];
  return value.slice(0,30).reduce((cart,item) => {
    const id = Number(item?.id);
    const product = productById.get(id);
    if(!product) return cart;
    const qty = Math.max(1,Math.min(99,Math.floor(Number(item.qty) || 1)));
    const requestedSize = String(item.size || "").toUpperCase();
    const size = Array.isArray(product.sizes) && product.sizes.includes(requestedSize) ? requestedSize : "";
    const current = cart.find(entry => entry.id === id && entry.size === size);
    if(current) current.qty = Math.min(99,current.qty + qty);
    else cart.push({id,qty,size});
    return cart;
  },[]);
}

function cartContext(value){
  const cart = normalizedCart(value);
  if(!cart.length) return "El carrito del cliente está vacío.";
  return cart.map(item => {
    const product = productById.get(item.id);
    const totalProductQuantity = cart
      .filter(entry => entry.id === item.id)
      .reduce((sum,entry) => sum + entry.qty,0);
    const unit = totalProductQuantity >= 10 ? product.wholesale : totalProductQuantity >= 2 ? product.duo : product.price;
    return `${product.name}${item.size ? ` talla ${item.size}` : ""}: ${item.qty} unidad(es), precio vigente L ${unit.toLocaleString("es-HN")} c/u`;
  }).join("\n");
}

function pageContext(value){
  const productId = Number(value?.productId);
  const currentProduct = productById.get(productId);
  if(!currentProduct) return "El cliente no está viendo una ficha de producto específica.";
  return `El cliente está viendo la ficha de ${currentProduct.name} (ID ${currentProduct.id}).`;
}

function outputText(apiResponse){
  const message = Array.isArray(apiResponse.output)
    ? apiResponse.output.find(item => item?.type === "message")
    : null;
  const content = Array.isArray(message?.content)
    ? message.content.find(item => item?.type === "output_text" || item?.type === "refusal")
    : null;
  if(content?.type === "refusal"){
    return JSON.stringify({
      reply:"No puedo ayudar con esa solicitud, pero sí puedo orientarte sobre los productos y servicios de Motomanía.",
      handoff:false,
      handoff_reason:"none",
      suggestions:["Ver cascos","Consultar ubicación"]
    });
  }
  if(content?.type !== "output_text" || !content.text) throw new Error("EMPTY_MODEL_RESPONSE");
  return content.text;
}

async function handleChat(request,response){
  if(request.method !== "POST"){
    jsonResponse(response,405,{error:"Método no permitido.",code:"METHOD_NOT_ALLOWED"});
    return;
  }

  if(!allowedByRateLimit(request)){
    jsonResponse(response,429,{
      error:"Has enviado varios mensajes seguidos. Esperá un momento y probá de nuevo.",
      code:"RATE_LIMITED"
    });
    return;
  }

  if(!process.env.OPENAI_API_KEY){
    jsonResponse(response,503,{
      error:"El asistente de IA todavía no está conectado en este servidor.",
      code:"AI_NOT_CONFIGURED"
    });
    return;
  }

  let body;
  try{
    body = await readJsonBody(request);
  }catch(error){
    jsonResponse(response,error.status || 400,{
      error:error.status === 413 ? "El mensaje es demasiado grande." : "Solicitud inválida.",
      code:error.status === 413 ? "BODY_TOO_LARGE" : "INVALID_JSON"
    });
    return;
  }

  const messages = normalizeMessages(body.messages);
  if(!messages.length || messages[messages.length - 1].role !== "user"){
    jsonResponse(response,400,{error:"Escribí una consulta para continuar.",code:"MESSAGE_REQUIRED"});
    return;
  }

  const requestInstructions = `${baseInstructions}

CONTEXTO DE ESTA CONVERSACIÓN
${pageContext(body.page)}
Carrito validado:
${cartContext(body.cart)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(),30000);
  const safetyIdentifier = crypto
    .createHmac("sha256",process.env.OPENAI_API_KEY)
    .update(`motomania:${clientAddress(request)}`)
    .digest("hex");

  try{
    const apiResponse = await fetch("https://api.openai.com/v1/responses",{
      method:"POST",
      headers:{
        "Authorization":`Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type":"application/json"
      },
      body:JSON.stringify({
        model:OPENAI_MODEL,
        reasoning:{effort:"low"},
        instructions:requestInstructions,
        input:messages,
        text:{
          verbosity:"low",
          format:outputSchema
        },
        max_output_tokens:450,
        safety_identifier:safetyIdentifier,
        store:false
      }),
      signal:controller.signal
    });

    const apiBody = await apiResponse.json().catch(() => ({}));
    if(!apiResponse.ok){
      console.error(`OpenAI respondió con estado ${apiResponse.status}.`);
      jsonResponse(response,502,{
        error:apiResponse.status === 401
          ? "La conexión privada de IA necesita una clave válida."
          : "MotoBot no pudo responder en este momento.",
        code:apiResponse.status === 401 ? "AI_AUTH_ERROR" : "AI_UPSTREAM_ERROR"
      });
      return;
    }

    if(apiBody.status === "incomplete") throw new Error("INCOMPLETE_MODEL_RESPONSE");
    const parsed = JSON.parse(outputText(apiBody));
    const reply = String(parsed.reply || "").trim().slice(0,1000);
    if(!reply) throw new Error("EMPTY_REPLY");

    jsonResponse(response,200,{
      reply,
      handoff:parsed.handoff === true,
      handoffType:parsed.handoff_reason,
      handoffReason:handoffLabels[parsed.handoff_reason] || handoffLabels.none,
      suggestions:Array.isArray(parsed.suggestions)
        ? parsed.suggestions.filter(value => typeof value === "string" && value.trim()).slice(0,3)
        : []
    });
  }catch(error){
    console.error(`Error de MotoBot: ${error.name === "AbortError" ? "tiempo de espera agotado" : error.message}`);
    jsonResponse(response,502,{
      error:error.name === "AbortError"
        ? "MotoBot tardó demasiado en responder. Probá otra vez."
        : "MotoBot no pudo responder en este momento.",
      code:error.name === "AbortError" ? "AI_TIMEOUT" : "AI_RESPONSE_ERROR"
    });
  }finally{
    clearTimeout(timeout);
  }
}

const mimeTypes = {
  ".html":"text/html; charset=utf-8",
  ".css":"text/css; charset=utf-8",
  ".js":"text/javascript; charset=utf-8",
  ".json":"application/json; charset=utf-8",
  ".png":"image/png",
  ".jpg":"image/jpeg",
  ".jpeg":"image/jpeg",
  ".webp":"image/webp",
  ".gif":"image/gif",
  ".bmp":"image/bmp",
  ".svg":"image/svg+xml",
  ".ico":"image/x-icon"
};

function safeStaticPath(urlPath){
  let decodedPath;
  try{
    decodedPath = decodeURIComponent(urlPath.split("?")[0]);
  }catch{
    return null;
  }
  const requestedPath = decodedPath === "/" ? "/index.html" : decodedPath;
  const relativePath = requestedPath.replace(/^[/\\]+/,"");
  const pathParts = relativePath.split(/[\\/]/);
  if(!relativePath || pathParts.some(part => part.startsWith("."))) return null;
  if(pathParts[0].toLowerCase() === "scripts") return null;
  const blocked = new Set(["server.js","package.json","CONFIGURAR-BOT.md"]);
  if(blocked.has(relativePath)) return null;
  if([".sqlite",".db",".ps1"].includes(path.extname(relativePath).toLowerCase())) return null;
  const absolutePath = path.resolve(ROOT,relativePath);
  const rootPrefix = `${path.resolve(ROOT)}${path.sep}`.toLowerCase();
  if(!absolutePath.toLowerCase().startsWith(rootPrefix)) return null;
  return absolutePath;
}

function serveStatic(request,response){
  if(request.method !== "GET" && request.method !== "HEAD"){
    jsonResponse(response,405,{error:"Método no permitido.",code:"METHOD_NOT_ALLOWED"});
    return;
  }
  const filePath = safeStaticPath(request.url || "/");
  if(!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()){
    response.writeHead(404,{"Content-Type":"text/plain; charset=utf-8","X-Content-Type-Options":"nosniff"});
    response.end("Página no encontrada.");
    return;
  }
  const extension = path.extname(filePath).toLowerCase();
  response.writeHead(200,{
    "Content-Type":mimeTypes[extension] || "application/octet-stream",
    "Cache-Control":extension === ".html" || extension === ".css" || extension === ".js" ? "no-cache" : "public, max-age=3600",
    "X-Content-Type-Options":"nosniff",
    "Referrer-Policy":"strict-origin-when-cross-origin"
  });
  if(request.method === "HEAD"){
    response.end();
    return;
  }
  fs.createReadStream(filePath).pipe(response);
}

const server = http.createServer((request,response) => {
  const requestUrl = new URL(request.url || "/",`http://${request.headers.host || "localhost"}`);
  if(requestUrl.pathname === "/api/chat"){
    handleChat(request,response);
    return;
  }
  if(requestUrl.pathname === "/catalog.js"){
    if(request.method !== "GET" && request.method !== "HEAD"){
      jsonResponse(response,405,{error:"Método no permitido.",code:"METHOD_NOT_ALLOWED"});
      return;
    }
    const runtime = fs.readFileSync(path.join(ROOT,"catalog.js"),"utf8");
    const injectedCatalog = `window.__MOTOMANIA_PRODUCTS__=${JSON.stringify(products).replace(/</g,"\\u003c")};\n${runtime}`;
    response.writeHead(200,{
      "Content-Type":"text/javascript; charset=utf-8",
      "Content-Length":Buffer.byteLength(injectedCatalog),
      "Cache-Control":"no-store",
      "X-Content-Type-Options":"nosniff"
    });
    response.end(request.method === "HEAD" ? "" : injectedCatalog);
    return;
  }
  if(requestUrl.pathname === "/api/products"){
    if(request.method !== "GET" && request.method !== "HEAD"){
      jsonResponse(response,405,{error:"Método no permitido.",code:"METHOD_NOT_ALLOWED"});
      return;
    }
    jsonResponse(response,200,{
      source:catalogSource,
      count:products.length,
      products:request.method === "HEAD" ? [] : products
    });
    return;
  }
  if(requestUrl.pathname === "/api/health"){
    jsonResponse(response,200,{
      ok:true,
      aiConfigured:Boolean(process.env.OPENAI_API_KEY),
      model:OPENAI_MODEL,
      catalogSource,
      catalogProducts:products.length
    });
    return;
  }
  serveStatic(request,response);
});

server.listen(PORT,"0.0.0.0",() => {
  console.log(`Motomanía disponible en http://localhost:${PORT}`);
  Object.values(os.networkInterfaces()).flat().forEach(network => {
    if(network && network.family === "IPv4" && !network.internal){
      console.log(`Celular en la misma red: http://${network.address}:${PORT}`);
    }
  });
  if(!process.env.OPENAI_API_KEY){
    console.log("MotoBot está visible, pero falta OPENAI_API_KEY en el archivo .env.");
  }else{
    console.log(`MotoBot conectado con ${OPENAI_MODEL}.`);
  }
});
