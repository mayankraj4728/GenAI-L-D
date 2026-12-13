import { Router } from "express";

export function createPlansRouter(plansController, aiController) {
  const router = Router();
  router.post("/preview", aiController.previewPlan);
  router.post("/confirm", aiController.confirmPlan);
  router.route("/").get(plansController.listPlans).post(plansController.createPlan);
  router
    .route("/:id")
    .get(plansController.getPlan)
    .patch(plansController.updatePlan)
    .delete(plansController.deletePlan);
  return router;
}
