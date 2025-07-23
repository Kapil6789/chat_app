import { ErrorHandler } from "../utils/utility.js"
import { TryCatch } from "./error.js"

import jwt from "jsonwebtoken"

const isAuthenticatedUser=TryCatch(async(req,res,next)=>{
        const token=req.cookies["chat-token"]
            if(!token){
                return next(new ErrorHandler("please login to access resource",401))
            }

            const decoded=jwt.verify(token,process.env.JWT_SECRET)
            req.user={id:decoded.id}
        next()
})

export {isAuthenticatedUser}