import type { ErrorRequestHandler, RequestHandler } from "express";

// Ventanas por IP, sin confiar en X-Forwarded-For arbitrario. En Render configurar TRUST_PROXY_HOPS.
export function limitarPeticiones(maximo = 120, ventanaMs = 60_000, reloj = Date.now): RequestHandler {
  const ventanas = new Map<string, { fin: number; cantidad: number }>();
  return (req, res, next) => {
    const ahora = reloj();
    for (const [clave, valor] of ventanas) if (valor.fin <= ahora) ventanas.delete(clave);
    const clave = req.ip ?? req.socket.remoteAddress ?? "desconocido";
    let ventana = ventanas.get(clave);
    if (!ventana && ventanas.size < 10000) {
      ventana = { fin: ahora + ventanaMs, cantidad: 0 };
      ventanas.set(clave, ventana);
    }
    if (!ventana || ++ventana.cantidad > maximo) {
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil(((ventana?.fin ?? ahora + ventanaMs) - ahora) / 1000))));
      res.status(429).json({ success: false, message: "Demasiadas solicitudes. Espera un momento e intenta de nuevo." });
      return;
    }
    next();
  };
}

export const manejarError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) { next(error); return; }
  const tipo = (error as { type?: string })?.type;
  const status = tipo === "entity.parse.failed" ? 400 : tipo === "entity.too.large" ? 413 : 500;
  if (status === 500) console.error("Fallo interno de la API");
  res.status(status).json({ success: false, message: status === 400
    ? "El cuerpo debe contener JSON válido." : status === 413
    ? "La solicitud supera el tamaño permitido." : "No pudimos completar la solicitud. Intenta de nuevo." });
};
