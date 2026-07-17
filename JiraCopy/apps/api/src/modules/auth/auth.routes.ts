import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { authRateLimiter, apiRateLimiter, refreshRateLimiter } from "../../middleware/rateLimiter.middleware";
import { validate } from "../../middleware/validate.middleware";
import { authController } from "./auth.controller";
import { loginBodySchema, registerBodySchema, updateProfileBodySchema } from "./auth.schemas";

const router = Router();

router.post(
  "/register",
  authRateLimiter,
  validate({ body: registerBodySchema }),
  authController.register
);

router.post("/login", authRateLimiter, validate({ body: loginBodySchema }), authController.login);

router.post("/refresh", refreshRateLimiter, authController.refresh);

router.post("/logout", authController.logout);

router.get("/me", authenticate, apiRateLimiter, authController.me);

router.patch(
  "/me",
  authenticate,
  apiRateLimiter,
  validate({ body: updateProfileBodySchema }),
  authController.updateMe
);

export default router;
