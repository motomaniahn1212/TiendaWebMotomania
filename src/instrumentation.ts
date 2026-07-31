import type { Instrumentation } from "next";

/**
 * Hostinger conserva stdout/stderr. Este registro deliberadamente no incluye
 * headers, cuerpos, IP, mensajes de adaptadores ni variables de entorno.
 */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  const digest =
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    /^[a-zA-Z0-9_-]{1,128}$/.test(error.digest)
      ? error.digest
      : null;
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string" &&
    /^[A-Z0-9_-]{1,64}$/.test(error.code)
      ? error.code
      : null;
  const developmentDetails =
    process.env.NODE_ENV === "development"
      ? {
          message:
            error instanceof Error ? error.message.slice(0, 500) : "Error de servidor sin mensaje.",
          path: request.path.split("?")[0],
        }
      : {};
  const rawErrorName = error instanceof Error ? error.name : "UnknownError";
  const errorName = /^[a-zA-Z][a-zA-Z0-9_.-]{0,79}$/.test(rawErrorName)
    ? rawErrorName
    : "UnknownError";
  console.error(
    "[motomania:request-error]",
    JSON.stringify({
      digest,
      code,
      errorName,
      method: request.method,
      route: context.routePath,
      routeType: context.routeType,
      revalidateReason: context.revalidateReason || null,
      ...developmentDetails,
    }),
  );
};
