import { Router } from "express";
import { createPost, deletePost, getPost, getPosts, getUserPosts, likePost } from "../controllers/post.controller.js";
import protectRoute from "../middleware/auth.middleware.js";
import { upload } from "../middleware/upload.middleware.js";

const router = Router();
//public routes
router.route('/').get(getPosts);
router.route('/:postId').get(getPost);
router.route('/user/:username').get(getUserPosts);

//protected routes
router.route('/').post(protectRoute,upload.single('image') ,createPost);
router.route('/:postId/like').post(protectRoute,likePost);
router.route('/:postId').delete(protectRoute,deletePost);
