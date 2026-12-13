import { Router } from "express";

export function createGoalsRouter(goalsController) {
  const router = Router();
  router.route("/").get(goalsController.listGoals).post(goalsController.createGoal);
  router.route("/:id").patch(goalsController.updateGoal).delete(goalsController.deleteGoal);
  return router;
}
