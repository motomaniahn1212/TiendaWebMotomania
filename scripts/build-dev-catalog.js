"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const ROOT = path.resolve(__dirname,"..");
const sourcePath = path.resolve(process.argv[2] || path.join(ROOT,".data","rms-public-products.json"));
const databaseDirectory = path.join(ROOT,".data");
const databasePath = path.join(databaseDirectory,"motomania-dev.sqlite");
const allowedKeys = new Set([
  "id",
  "sku",
  "name",
  "category",
  "sizes",
  "price",
  "duo",
  "wholesale",
  "old",
  "promo",
  "tag",
  "description",
  "image",
  "stockStatus"
]);
const forbiddenKey = /(cost|supplier|vendor|provider|proveedor)/i;

if(!fs.existsSync(sourcePath)) throw new Error(`No existe el archivo público de importación: ${sourcePath}`);
fs.mkdirSync(databaseDirectory,{recursive:true});

const products = JSON.parse(fs.readFileSync(sourcePath,"utf8"));
if(!Array.isArray(products) || products.length < 1) throw new Error("El catálogo público está vacío.");

for(const product of products){
  for(const key of Object.keys(product)){
    if(!allowedKeys.has(key)) throw new Error(`Campo no permitido en el catálogo: ${key}`);
    if(forbiddenKey.test(key)) throw new Error(`Campo sensible rechazado: ${key}`);
  }
  if(!Number.isInteger(Number(product.id)) || !String(product.name || "").trim()){
    throw new Error("Se encontró un producto sin identificador o nombre.");
  }
}

const temporaryPath = `${databasePath}.next`;
if(fs.existsSync(temporaryPath)) fs.rmSync(temporaryPath);
const database = new DatabaseSync(temporaryPath);

try{
  database.exec(`
    PRAGMA journal_mode = DELETE;
    PRAGMA synchronous = FULL;
    CREATE TABLE products (
      id INTEGER PRIMARY KEY,
      sku TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      sizes_json TEXT NOT NULL DEFAULT '[]',
      price REAL NOT NULL,
      duo REAL NOT NULL,
      wholesale REAL NOT NULL,
      old_price REAL,
      promo INTEGER NOT NULL DEFAULT 0 CHECK (promo IN (0, 1)),
      tag TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL,
      stock_status TEXT NOT NULL DEFAULT 'Disponible para cotizar'
    );
    CREATE INDEX products_category_index ON products(category);
    CREATE INDEX products_name_index ON products(name);
    CREATE TABLE metadata (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const insert = database.prepare(`
    INSERT INTO products (
      id, sku, name, category, sizes_json, price, duo, wholesale,
      old_price, promo, tag, description, image, stock_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  database.exec("BEGIN IMMEDIATE");
  try{
    for(const product of products){
      const sizes = Array.isArray(product.sizes)
        ? product.sizes
        : typeof product.sizes === "string" && product.sizes.trim()
          ? [product.sizes.trim()]
          : [];
      insert.run(
        Number(product.id),
        String(product.sku || ""),
        String(product.name),
        String(product.category || "Accesorios"),
        JSON.stringify(sizes),
        Number(product.price),
        Number(product.duo),
        Number(product.wholesale),
        product.old == null ? null : Number(product.old),
        product.promo ? 1 : 0,
        String(product.tag || ""),
        String(product.description || ""),
        String(product.image),
        String(product.stockStatus || "Disponible para cotizar")
      );
    }
    database.exec("COMMIT");
  }catch(error){
    database.exec("ROLLBACK");
    throw error;
  }

  const metadataInsert = database.prepare("INSERT INTO metadata (key, value) VALUES (?, ?)");
  metadataInsert.run("product_count",String(products.length));
  metadataInsert.run("created_at",new Date().toISOString());
}finally{
  database.close();
}

if(fs.existsSync(databasePath)) fs.rmSync(databasePath);
fs.renameSync(temporaryPath,databasePath);
console.log(`SQLite listo con ${products.length} productos públicos.`);
