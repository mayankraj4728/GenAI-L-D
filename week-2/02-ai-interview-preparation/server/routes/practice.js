import { Router } from "express";

export function createPracticeRouter(practiceController) {
  const router = Router();
  router.post("/generate", practiceController.generateSet);
  router.post("/review", practiceController.reviewAnswer);
  return router;
}
