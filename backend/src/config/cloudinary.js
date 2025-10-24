import {v2 as cloudinary} from 'cloudinary';
import fs from 'fs';

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadtOnCloudinary = async(localfilePath)=> {
   try {
       if(!localfilePath){
            return null;
       }
       //upload the file on cloudinary 
       const response = await cloudinary.uploader.upload(localfilePath,{
           resource_type:'auto',
           transformation:[
            {width:800  , height:600 , crop:'limit' },
            {quality:'auto'},
            {format:'auto'}
           ]
       })

       //file has been uploaded successfully
       console.log("file uploaded on cloudinary successfully",response.url);
       return response.secure_url;

   } catch (error) {
       fs.unlinkSync(localfilePath);//remove the locallyy saved temporary file as the uplaod operation got failed.
       return null; 
   }
}
export {uploadtOnCloudinary};