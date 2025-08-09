import { ErrorHandler } from "../utils/utility.js"
import { TryCatch } from "./error.js"

import jwt from "jsonwebtoken"

const isAuthenticatedUser = TryCatch(async (req, res, next) => {
    const token = req.cookies["chat-token"]
    if (!token) {
        return next(new ErrorHandler("please login to access resource", 401))
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = { id: decoded.id }
    next()
})


const adminOnly = TryCatch(async (req, res, next) => {
    const token = req.cookies["chat_admin_token"]
    if (!token) {
        return next(new ErrorHandler("only admin can access the route", 401))
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

        const adminSecretKey = process.env.ADMIN_SECRET_KEY;
    const isMatched = decoded === adminSecretKey;

    if (!isMatched) {
      return next(new ErrorHandler("Invalid admin token", 403));
    }

  next()

})


export { isAuthenticatedUser, adminOnly }