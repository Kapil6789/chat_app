import jwt from "jsonwebtoken"





const sendToken=(res,user,code,message)=>{

  const token=jwt.sign({id:user.id},process.env.JWT_SECRET)
  return res.status(code).cookie("chat-token",token,{
        maxAge:24*60*60*1000,
        httpOnly:true,
        secure:true,
        sameSite:"none"
  }).json({
    success:true,
    message:message,
 
  })


}

const deleteFilesFromCloudinary=async()=>{
  
}


const emitEvent=(req,users,event,data)=>{
  console.log("emmiting user",event)
}

 
export {emitEvent,sendToken,deleteFilesFromCloudinary}