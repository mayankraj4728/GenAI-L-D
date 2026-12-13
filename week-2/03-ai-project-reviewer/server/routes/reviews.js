import { Router } from "express";

export function createReviewsRouter(reviewsController) {
  const router = Router();
  router.patch("/:id/approve", reviewsController.approveReview);
  return router;
}
