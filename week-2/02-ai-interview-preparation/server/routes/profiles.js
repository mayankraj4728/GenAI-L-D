import { Router } from "express";

export function createProfilesRouter(profilesController) {
  const router = Router();
  router.route("/").get(profilesController.listProfiles).post(profilesController.createProfile);
  router.get("/:id/reviews", profilesController.listProfileReviews);
  router.get("/:id/practice-sets", profilesController.listProfilePracticeSets);
  return router;
}
