import { Router } from "express";
import {followUser, getCurrentUser, getUserProfile , syncUser, updateProfile } from "../controllers/user.controller.js";
import protectRoute from "../middleware/auth.middleware.js";

const router = Router();
router.route('/profile/:username').get(getUserProfile);
router.route('/sync').post(protectRoute,syncUser);
router.route('/me').get(protectRoute,getCurrentUser);
router.route('/profile').put(protectRoute,updateProfile);
router.route("/follow/:targetUserId").post(protectRoute,followUser);

