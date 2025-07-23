import express from "express"
import { isAuthenticatedUser } from "../middleware/auth.js"
import { newGroupChat,getMyChat,getMyGroups,addMembers, removeMembers,leaveGroup, getChatDetails,renameGroup,deleteChat,getMessages } from "../controllers/chat.js"
import {attachmentsMulter} from "../middleware/multer.js"
import {sendAttachment} from "../controllers/chat.js"
import { newGroupValidator,validateHandler,addMemberValidator,removeMemberValidator,
    sendAttachmentValidator,chatIdValidator,renameValidator } from "../lib/validator.js"
const app=express.Router()

app.use(isAuthenticatedUser)
app.post("/new",newGroupValidator(),validateHandler,newGroupChat)
app.get("/my",getMyChat)
app.get("/my/groups",getMyGroups)
app.put("/addMembers",addMemberValidator(),validateHandler,addMembers)
app.put("/removeMembers",removeMemberValidator(),validateHandler,removeMembers)
app.delete("/leave/:id",chatIdValidator(),validateHandler,leaveGroup)
app.post("/message",attachmentsMulter,sendAttachmentValidator(),validateHandler,sendAttachment)
app.get("/messages/:id",chatIdValidator(),validateHandler,getMessages)
app.route("/:id").get(getChatDetails,chatIdValidator(),validateHandler).put(renameValidator(),validateHandler,renameGroup).delete(deleteChat,chatIdValidator(),validateHandler)


export default app;