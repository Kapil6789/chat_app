import express from "express"
import userRouter from "./routes/user.js"
import chatRouter from "./routes/chat.js"
import { errorMiddleware } from "./middleware/error.js"
import cookieParser from "cookie-parser"
import { createGroupChats ,createSingleChats,createMessage,createMessageInChat} from "./seeders/chat.js"

// createUser(10)
// createSingleChats(10)
// createGroupChats(10)
// createMessage(10)
// createMessageInChat(31,30)

const app=express()

app.use(express.json())
app.use(express.urlencoded({extended:true}))

app.use(cookieParser())
app.use("/user",userRouter)
app.use("/chat",chatRouter)

app.get("/",(req,res)=>{
   res.send("hello")
})

app.use(errorMiddleware)

app.listen(3000,()=>{
    console.log("server is running")
})