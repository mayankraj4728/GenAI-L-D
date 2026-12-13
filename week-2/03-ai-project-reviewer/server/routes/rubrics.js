import { Router } from "express";

export function createRubricsRouter(rubricsController) {
  const router = Router();
  router.route("/").get(rubricsController.listRubrics).post(rubricsController.createRubric);
  return router;
}
