import express from "express"
import { allUsers,allChats , allMessages, getDashboardStats,adminLogin,adminLogout,getAdminData } from "../controllers/admin.js";
import { adminLoginValidation,validateHandler } from "../lib/validator.js";
import { adminOnly } from "../middleware/auth.js";
const app=express.Router();

app.post("/verify",adminLoginValidation(),validateHandler,adminLogin)

app.get("/logout",adminLogout)


app.use(adminOnly)
app.get("/",getAdminData)

app.get("/users",allUsers)

app.get("/chats",allChats)

 app.get("/messages",allMessages)
app.get("/stats",getDashboardStats)


export default app
