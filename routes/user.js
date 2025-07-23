import express from "express"
import { isAuthenticatedUser } from "../middleware/auth.js"
import { singleAvatar } from "../middleware/multer.js"
import {newUser,login, getMyProfile, logout,searchUser,sendFriendRequest}from "../controllers/users.js"
import {registerValidator,validateHandler,loginValidator,sendRequestValidator} from "../lib/validator.js"
const app=express.Router()

app.post("/new",singleAvatar,registerValidator(),validateHandler, newUser)
app.post("/login",loginValidator(),validateHandler,login)

app.use(isAuthenticatedUser)
app.get("/me",getMyProfile)
app.get("/logout",logout)
app.get("/search",searchUser)
app.put("/sendRequest",sendRequestValidator(),validateHandler,sendFriendRequest)

export default app;