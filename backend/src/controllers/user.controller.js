import asyncHandler from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import userModel from "../models/user.model.js";
import {clerkClient, getAuth} from '@clerk/express';
import notificationModel from "../models/notification.model.js";

const getUserProfile = asyncHandler(async(req,res)=> {
    const {username} = req.params;
    if(!username){
      console.log("Error getting username from params",username);
      return res
        .status(400)
        .json(new ApiResponse(400, "Username param is required"));
    }
    const user = await userModel.findOne({username})
    .select('-__v -email -clerkId')
      .populate('followers', 'username profilePicture')
      .populate('following', 'username profilePicture')
      .lean();

    if(!user){
      throw new ApiError(404,"User not found");
    }
    return res
    .status(200)
    .json(new ApiResponse(200,"User profile fetched successfully",user));
})

const updateProfile = asyncHandler(async(req , res)=> {
     const {userId} = getAuth(req);

     const user = await userModel.findOneAndUpdate({clerkId : userId},req.body , {new:true});

     console.log("Updated user:",user);

     if(!user){
         throw new ApiError(404 , "User not found");
     }
     return res
     .status(200)
     .json(new ApiResponse(200 , "User profile updated successfully" ));
})

const syncUser = asyncHandler(async(req , res)=> {  // for creating user in our mongodb from clerk data
  const {userId} = getAuth(req);
  //Check if the user alredy exists in the mongoDb 
  const existingUser  = await userModel.findOne({clerkId: userId});
  if(existingUser){
    throw new ApiError(409 , "User alredy exists.");
  }
  //create new user from clerk data
  const clerkUser = await clerkClient.users.getUser(userId);

  console.log("Clerk User data:",clerkUser);

  const userData = {
      clerkId:userId,
      email: clerkUser.emailAddresses?.[0]?.emailAddress,
      firstName:clerkUser.firstName,
      lastName:clerkUser.lastName,
      username:clerkUser.emailAddresses?.[0]?.emailAddress.split("@")[0],
      profilePicture:clerkUser.imageUrl || ""
  };

  const user = await userModel.create(userData);
  return res
  .status(201)
  .json(new ApiResponse(201 , "User created successfully" ,{
     // return safe subset
      _id: user._id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      profilePicture: user.profilePicture
  }));
})

const getCurrentUser = asyncHandler(async(req , res)=> {
  const {userId} = getAuth(req);
  const user = await userModel.findOne({clerkId : userId});
  if(!user){
     return res
     .status(404)
     .json(new ApiResponse(404 , "User not found"));
  }
  return res
  .status(200)
  .json(new ApiResponse(200,'current user fetched successfully',user));
})

const followUser = asyncHandler(async(req , res)=> {
    const {userId} = getAuth(req);
    const {targetUserId} = req.params;

    if(userId === targetUserId){
      throw new ApiError(400 , "You cannot follow yourself");
    }
    const currentUser = await userModel.findOne({clerkId:userId}).select('_id following');

    const targetUser = await userModel.findOne({clerkId:targetUserId}).select('_id followers');

    if(!currentUser ||!targetUser){
      throw new ApiError(404 , "User not found");
    } 
    const isFollowing = currentUser.following.includes(targetUser._id);

    if(isFollowing){
      //unfollow
      await userModel.findByIdAndUpdate(currentUser._id ,{
         $pull: { following: targetUser._id }
      });
      await userModel.findByIdAndUpdate(targetUser._id,{
          $pull: { followers: currentUser._id }
      });
    }else{
      //follow
      await userModel.findByIdAndUpdate(currentUser._id ,{
        $push:{following:targetUser._id}
      });
      await userModel.findByIdAndUpdate(targetUser._id,{
          $push: { followers: currentUser._id }
      });
    }

    //create notification
    await notificationModel.create({
      from:currentUser._id,
      to:targetUser._id,
      type:'follow'
    })

    return res
    .status(200)
    .json(new ApiResponse(200, isFollowing ? "User unfollowed successfully" : "User followed successfully"));
});

export {
   getUserProfile,
   updateProfile,
   syncUser,
   getCurrentUser,
   followUser
};