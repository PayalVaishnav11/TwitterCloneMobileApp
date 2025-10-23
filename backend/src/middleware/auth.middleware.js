import { ApiResponse } from "../utils/ApiResponse"

const protectRoute = (req , res , next)=> {
  if(!req.auth().isAuthenticated) {
    return res
    .status(401)
    .json(new ApiResponse(401,'Unauthorized -you must be loggged in'))
  }
  next();
}
export default protectRoute;