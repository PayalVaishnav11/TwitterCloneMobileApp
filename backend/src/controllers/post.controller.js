import asyncHandler from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import postModel from "../models/post.model.js";
import {getAuth} from '@clerk/express';
import { uploadtOnCloudinary } from "../config/cloudinary.js";
import notificationModel from "../models/notification.model.js";
import userModel from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";

const getPosts = asyncHandler(async(req , res)=> {
   const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
   const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
   const skip = (page - 1) * limit;
   
   const [posts, total] = await Promise.all([
      postModel.find()
        .sort({createdAt:-1})
        .skip(skip)
        .limit(limit)
        .populate('user','username firstName lastName profilePicture')
        .populate({
          path:'comments',
          options: { sort: { createdAt: -1 }, limit: 3 },
          populate:{
            path:'user',
            select:'username firstName lastName profilePicture'
          }
        })
        .lean(),
      postModel.estimatedDocumentCount()
    ]);

    return res
    .status(200)
    .json(new ApiResponse(200 , "Posts fetched successfully", {
      items: posts,
      page,
      limit,
      total
    }));
});

const getPost = asyncHandler(async(req , res )=> { //to get single post
    const {postId} = req.params;

    const post = await postModel.findById(postId)
     .populate('user','username firstName lastName profilePicture')
     .populate({
      path:'comments',
      populate:{
        path:'user',
        select:'username firstName lastName profilePicture'
      }
     });

     if(!post){
        throw new ApiError(404 , "Post not found");
     }
     return res
     .status(200)
     .json(new ApiResponse(200 , "Post fetched successfully", post));
});

const getUserPosts = asyncHandler(async(req , res)=> {
    const {username} = req.params;

    const user = await userModel.findOne({username});
    console.log("user in getUserPosts",user);

    if(!user){
      throw new ApiError(404 , "User not found");
    }
    const posts = await postModel.find({user:user._id})
          .sort({createdAt:-1})
          .populate('user','username firstName lastName profilePicture')
          .populate({
              path:'comments',
              populate:{
                path:'user',
                select:'username firstName lastName profilePicture'
              }
            })
    return res
    .status(200)
    .json(new ApiResponse(200 , "User posts fetched successfully", posts));
});

const createPost = asyncHandler(async(req , res)=> {
     const {userId} = getAuth(req);
     const {content} = req.body;
     const imageFile = req.file;
     console.log("imageFile",imageFile);

     if(!content && !imageFile){
        throw new ApiError(400 , "Post must contain either content or image");
     }
     const user = await userModel.findOne({clerkId:userId});
     if(!user){
        throw new ApiError(404 , "User not found");
     }
     if(imageFile){
        imageUrl = await uploadtOnCloudinary(imageFile);
        if(!imageUrl){
          throw new ApiError(500 , "Failed to upload image");
        }
     }
     const post = await postModel.create({
         user:user._id,
         content: content || "",
         image:imageUrl,
     })
     return res
     .status(201)
     .json(new ApiResponse(201 , "Post created successfully", post));
});

const likePost = asyncHandler(async(req , res)=> {
    const {userId} = getAuth(req);
    const {postId} = req.params;
   console.log("postId",postId);

    const user = await userModel.findOne({clerkId:userId});
    console.log("user in likePost",user);
    if(!user){
        throw new ApiError(404 , "User not found");
    }
    const post = await postModel.findById(postId);
    if(!post){
      throw new ApiError(404 , "Post not found");
    }
    const isLiked = post.likes.includes(user._id);
    console.log("isLiked",isLiked);

    if(isLiked){
      //unlike
      await postModel.findByIdAndUpdate(postId,{
        $pull:{likes:user._id}
      });

    }else{
        //like
        await postModel.findByIdAndUpdate(postId,{
          $push:{likes:user._id}
        });

        //create a notification for the post owner
        if(post.user.toString() !== user._id.toString()){
          await notificationModel.create({
             from :user._id,
             to:post.user,
             type:'like',
             post:postId
          })
        }
    }
    return res
    .status(200)
    .json(new ApiResponse(200 , isLiked ? "Post unliked successfully" : "Post liked successfully"));

})

const deletePost = asyncHandler(async(req , res)=> {
    const {userId} = getAuth(req);
    const {postId} = req.params;

    const user = await userModel.findOne({clerkId:userId});
    if(!user){
        throw new ApiError(404 , "User not found");
    }
    const post = await postModel.findById(postId);
    if(!post){
      throw new ApiError(404 , "Post not found");
    }
    if(post.user.toString() !== user._id.toString()){
      throw new ApiError(403 , "You are not authorized to delete this post");
    }
    //delete all comments associated with the post
    await CommentModel.deleteMany({post:postId});
    //delete the post
    await postModel.findByIdAndDelete(postId);

    return res
    .status(200)
    .json(new ApiResponse(200 , "Post deleted successfully"));
});

export {
  getPosts,
  getPost,
  getUserPosts,
  createPost,
  likePost,
  deletePost
}


