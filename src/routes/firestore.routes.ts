import { Router } from "express";
import { consultarPruebas } from "../controllers/firestore.controller";

import { verificarToken } from "../middlewares/verificarToken";

const router = Router();

/**
 * @swagger
 * /api/pruebas:
 *   get:
 *     summary: Consultar documentos de prueba
 *     description: Obtiene los documentos almacenados en la colección pruebas de Firestore.
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Firestore
 *     responses:
 *       200:
 *         description: Documentos consultados correctamente.
 *       401: { description: Sesión ausente, inválida o revocada }
 *       500:
 *         description: Error interno al consultar Firestore.
 */
router.get("/pruebas", verificarToken, consultarPruebas);

export default router;