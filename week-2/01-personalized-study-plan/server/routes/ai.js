import { Router } from "express";

export function createAiRouter(aiController) {
  const router = Router();
  router.post("/chat", aiController.chat);
  return router;
}
