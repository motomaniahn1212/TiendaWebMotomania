import { describe, expect, it } from "vitest";

import {
  DATABASE_CONNECTION_LIMIT,
  databaseConfigFromEnvironment,
  databaseConfigFromUrl,
} from "../../src/server/database/config";

describe("configuración de la réplica MySQL", () => {
  it("fuerza un máximo de ocho conexiones aunque la URL solicite más", () => {
    const config = databaseConfigFromUrl(
      "mysql://unused:unused@db.example.com:3307/catalog?connection_limit=99",
    );
    expect(config.connectionLimit).toBe(DATABASE_CONNECTION_LIMIT);
    expect(config.connectionLimit).toBe(8);
    expect(config.port).toBe(3307);
  });

  it("activa TLS salvo que se deshabilite explícitamente", () => {
    expect(databaseConfigFromUrl("mysql://unused:unused@db.example.com/catalog").ssl).toBe(true);
    expect(
      databaseConfigFromUrl("mysql://unused:unused@db.example.com/catalog?ssl=false").ssl,
    ).toBe(false);
  });

  it("rechaza protocolos que no sean MySQL/MariaDB", () => {
    expect(() =>
      databaseConfigFromUrl("postgresql://unused:unused@db.example.com/catalog"),
    ).toThrow();
  });

  it("impide desactivar TLS en producción", () => {
    expect(() =>
      databaseConfigFromEnvironment({
        NODE_ENV: "production",
        DATABASE_URL: "mysql://unused:unused@db.example.com/catalog?ssl=false",
      }),
    ).toThrow(/debe usar TLS/i);
  });
});
