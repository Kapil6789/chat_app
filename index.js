import express from "express"
import userRouter from "./routes/user.js"
import chatRouter from "./routes/chat.js"
import adminRouter from "./routes/admin.js"
import { errorMiddleware } from "./middleware/error.js"
import cookieParser from "cookie-parser"
import {Server} from "socket.io"
import {v4 as uuid} from "uuid"
import {createServer} from "http"
import { getSocket } from "./lib/helper.js"
import cors from "cors"
import cloudinary from "cloudinary"
import { createGroupChats ,createSingleChats,createMessage,createMessageInChat} from "./seeders/chat.js"
import { createUser } from "./seeders/user.js"
// createUser(30)
// createSingleChats(30)
// createGroupChats(30)
// createMessage(30)
// createMessageInChat(31,40)
// cloudinary.config({
//     cloud_name:process.env.CLOUDINARY_CLOUD_NAME,
//     api_key:process.env.CLOUDINARY_API_KEY,
//     api_secret:process.env.CLOUDINARY_SECRET_KEY
// })


const app=express()
const server=createServer(app)
const io=new Server(server,{})


cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

app.use(express.json())
app.use(express.urlencoded({extended:true}))
app.use(cookieParser())

app.use(cors({

  origin: [
    "http://localhost:5173",
    "http://localhost:4173",
  ],
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true,

}))





app.use("/api/v1/user",userRouter)
app.use("/api/v1/chat",chatRouter)
app.use("/api/v1/admin",adminRouter)


const userSocketIds=new Map()

io.on("connection",(socket)=>{
    const user={
        id:"kaijh",
        name:"kapil",

    }
    userSocketIds.set(user.id.toString(),socket.id)
    console.log(userSocketIds)

    socket.on("NEW_MESSAGE",async({chatId,message,members})=>{
        
        const MessageForRealTime={
            content:message,
            id:uuid(),
            sender:{
                id:user.id,
                name:user.name
            },
            chat:chatId,
            createdAt: new Date().toISOString()
        }
        const messageForDb={
            content:message,
            sender:user.id,
            chat:chatId
        }
        const memberSockets=getSocket(members)
        io.to(memberSockets).emit("NEW_MESSAGE",{
            chatId,
            message:MessageForRealTime
        })
        io.to(memberSockets).emit("NEW_MESSAGE_ALERT",{chatId})

        try{
            await Message.create(messageForDb)
        }
        catch(err){
            console.log(err)
        }
    })

    socket.on("disconnect",()=>{
        console.log("user disconnected")
        userSocketIds.delete(user.id.toString())
    })
})


app.use(errorMiddleware)

server.listen(3000,()=>{
    console.log("server is running")
})

export{userSocketIds}