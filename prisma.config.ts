import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Prisma necesita una URL para generar el cliente, aunque CI use el catálogo demo.
    // El runtime solo instancia Prisma cuando DATABASE_URL sí está configurada.
    url: process.env.DATABASE_URL ?? "mysql://unused:unused@127.0.0.1:3306/unused",
  },
});
