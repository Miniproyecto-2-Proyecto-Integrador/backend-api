import swaggerJsdoc from "swagger-jsdoc";

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Mini Proyecto 2 - Backend API",
      version: "1.0.0",
      description:
        "Documentación de la API del sistema de salas de estudio colaborativas.",
    },
    servers: [
      {
        url: process.env.API_URL || "http://localhost:3000",
        description: process.env.API_URL
          ? "Servidor desplegado"
          : "Servidor local",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Token de Firebase del usuario con sesión iniciada.",
        },
      },
    },
  },
  // The production image contains compiled JavaScript, so it must retain the
  // @swagger comments from TypeScript for swagger-jsdoc to read them.
  apis: ["./dist/routes/*.js"],
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions) as { paths: Record<string, Record<string, any>> };
swaggerSpec.paths["/"] = { get: { summary: "Disponibilidad del Backend API", tags: ["Estado"], responses: { "200": { description: "Servicio disponible" } } } };
for (const [ruta, operaciones] of Object.entries(swaggerSpec.paths)) {
  if (!ruta.startsWith("/api/")) continue;
  for (const [metodo, operacion] of Object.entries(operaciones)) {
    if (!["get", "post", "patch", "delete", "put"].includes(metodo)) continue;
    operacion.responses["429"] = { description: "Límite de solicitudes por IP; Retry-After indica segundos de espera", headers: { "Retry-After": { schema: { type: "integer" } } } };
    if (["post", "patch", "put"].includes(metodo)) {
      operacion.responses["413"] = { description: "Cuerpo mayor a 100 KB" };
      operacion.responses["400"] ??= { description: "Datos o JSON inválidos" };
    }
  }
}
