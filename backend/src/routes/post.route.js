import { Router } from "express";
import { getPost, getPosts, getUserPosts } from "../controllers/post.controller.js";
import protectRoute from "../middleware/auth.middleware.js";

const router = Router();
//public routes
router.route('/').get(getPosts);
router.route('/:postId').get(getPost);
router.route('/user/:username').get(getUserPosts);

//protected routes
router.route('/').post(protectRoute, createPost);