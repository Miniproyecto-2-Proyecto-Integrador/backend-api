import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger";
import firestoreRoutes from "./routes/firestore.routes";
import usuariosRoutes from "./routes/usuarios.routes";
import salasRoutes from "./routes/salas.routes";

import eliminarCuentaRoutes from "./routes/eliminarCuenta.routes";

import { limitarPeticiones, manejarError } from "./middlewares/seguridad";

const app = express();
const saltosProxy = Number(process.env.TRUST_PROXY_HOPS ?? "0");
if (!Number.isInteger(saltosProxy) || saltosProxy < 0 || saltosProxy > 5) throw new Error("TRUST_PROXY_HOPS debe ser un entero entre 0 y 5");
app.set("trust proxy", saltosProxy);
app.disable("x-powered-by");

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:8080",
  "https://frontend-mp2-delta.vercel.app",
];

app.use(
  cors({
    origin: allowedOrigins,
  })
);
app.use("/api", limitarPeticiones());
app.use(express.json({ limit: "100kb" }));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const PORT = process.env.PORT || 3000;

// Ruta principal
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend API funcionando correctamente",
  });
});

// Rutas de Firestore
app.use("/api", eliminarCuentaRoutes);
app.use("/api", firestoreRoutes);

app.use("/api", usuariosRoutes);
app.use("/api", salasRoutes);

app.use((_req, res) => { res.status(404).json({ success: false, message: "La ruta solicitada no existe." }); });
app.use(manejarError);

app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en el puerto ${PORT}`);
});
