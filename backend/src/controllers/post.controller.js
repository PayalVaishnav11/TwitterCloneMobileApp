import asyncHandler from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import postModel from "../models/post.model.js";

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

export {
  getPosts,
  getPost,
  getUserPosts
}


