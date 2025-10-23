import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import {clerkMiddleware} from '@clerk/express';


dotenv.config({
  path: './.env'
});

const app = express();
app.get('/',(req,res)=>{
  res.send("Hello from server Payal here  !")
})
app.use(cors({
  origin:process.env.CORS_ORIGIN,
  credentials:true
}))
// app.use we use when we want to use any middleware in our express application
app.use(express.json()); // to parse json data
app.use(clerkMiddleware()); // to use clerk middleware for authentication

import userRoutes from './routes/user.route.js';
import postRoutes from './routes/post.route.js';
app.use('/api/users',userRoutes);
app.use('/api/posts',postRoutes);

connectDB()
.then(()=> {
    app.listen(process.env.PORT, () => {
        console.log(`Server is running on port : ${process.env.PORT}`);
    })
})
.catch((error) =>{
  console.log("MongoDb connection failed !!",error);
})
