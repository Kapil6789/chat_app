import jwt from "jsonwebtoken"
import { getBase64 } from "../lib/helper.js";
import {v2 as cloudinary} from "cloudinary";
import { v4 as uuidv4 } from "uuid";


const sendToken=(res,user,code,message)=>{

  const token=jwt.sign({id:user.id},process.env.JWT_SECRET)
  return res.status(code).cookie("chat-token",token,{
             maxAge: 24 * 60 * 60 * 1000, // 1 day
      httpOnly: true,
      secure: true, // false in dev
      sameSite: "none",
  }).json({
    success:true,
    message:message, 
    token:token
  })
}

const deleteFilesFromCloudinary=async(public_id)=>{
  
}


const emitEvent=(req,users,event,data)=>{
  console.log("emmiting user",event)
}

 
const uploadFilesToCloudinary=async(files=[])=>{
const uploadPromises=files.map((file)=>{
  return new Promise((resolve,reject)=>{
    cloudinary.uploader.upload(getBase64(file),{
      resource_type:"auto",
      public_id:uuidv4()
    },(error,result)=>{
      if(error){
        return reject(error)
      }
      else{
          resolve(result)

      }
    })
  })
})
try{
const result=await Promise.all(uploadPromises)
const formattedResults=result.map((result)=>({
  public_id:result.public_id,
  secureUrl:result.secure_url
}))
return formattedResults
}
catch(err){
  throw new Error("error uplaoding fiels in cloudinary",err)
}
}





export {emitEvent,sendToken,deleteFilesFromCloudinary,uploadFilesToCloudinary}