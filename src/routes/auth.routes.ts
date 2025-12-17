import { Router } from "express";
import { signup, login, getProfile, getAllUsers } from "../controller/auth.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.get("/profile", authenticate, getProfile);
router.get("/users", authenticate, getAllUsers);

export default router;
