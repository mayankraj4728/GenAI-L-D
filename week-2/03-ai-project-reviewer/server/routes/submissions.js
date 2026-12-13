import { Router } from "express";

export function createSubmissionsRouter(submissionsController, reviewsController) {
  const router = Router();
  router
    .route("/")
    .get(submissionsController.listSubmissions)
    .post(submissionsController.createSubmission);
  router.get("/:id", submissionsController.getSubmission);
  router
    .route("/:id/reviews")
    .get(reviewsController.listSubmissionReviews)
    .post(reviewsController.generateReview);
  return router;
}
