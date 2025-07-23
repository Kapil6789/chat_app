import {emitEvent, sendToken} from "../utils/features.js"
import prisma from "../prisma/connector.js"
import bcrypt from "bcrypt"
import { TryCatch } from "../middleware/error.js"
import { ErrorHandler } from "../utils/utility.js"
import { NEW_REQUEST } from "../constants/events.js"

const newUser=TryCatch(async(req,res,next)=>{

   const{name,username,password,bio}=req.body;
   console.log(req.body)
   const avatar={
    public_id:"kjh",
    url:"fffhg"
   }
  if (!password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    console.log(hashedPassword)
    const user=await prisma.user.create({
     data:{
        name:name,
        username:username,
        bio:bio,
        password:hashedPassword,
        avatar:{create:avatar}
     }
   })
   sendToken(res,user,201,"user created")
})




const login=TryCatch(async(req,res,next)=>{
    
     const{username,password}=req.body;
  
    const user=await prisma.user.findUnique({
        where:{
            username:username
        }
    })
      if(!user) return next( new ErrorHandler("Invalid Username or Password",401))

    const isMatch=await bcrypt.compare(String(password),user.password)

    if(!isMatch) return next(new ErrorHandler("Invalid Username or Password",401))

    sendToken(res,user,200,`Welcome back ${user.username}`)
})


  
const getMyProfile=TryCatch(async(req,res,next)=>{
    const user=await prisma.user.findUnique({
        where:{
            id:req.user.id
        },
        select:{
            id:true,
            name:true,
            username:true,
            avatar:true           
        }
    })
    res.status(200).json({
            success:true,
            user
    })
})


const logout=TryCatch(async(req,res,next)=>{
    res.status(200).cookie("chat-token","",{
         maxAge:0,
        httpOnly:true,
        secure:true,
        sameSite:"none"
    }).json({
        message:"Logged out successfully"
    })
})



const searchUser = TryCatch(async (req, res, next) => {
  const { name = "" } = req.query;
  const loggedInUserId = req.user.id;

  // 1. Get all 1-on-1 chats involving this user
  const myChats = await prisma.chat.findMany({
    where: {
      groupChat: false,
      members: {
        some: {
          userId: loggedInUserId,
        },
      },
    },
    select: {
      members: {
        select: {
          userId: true,
        },
      },
    },
  });

  // 2. Flatten member IDs from those chats
  const chattedUserIds = new Set();
  myChats.forEach(chat => {
    chat.members.forEach(member => {
      if (member.userId !== loggedInUserId) {
        chattedUserIds.add(member.userId);
      }
    });
  });

  // 3. Search for users not in the chatted list and not self
  const users = await prisma.user.findMany({
    where: {
      id: {
        notIn: [ ...chattedUserIds, loggedInUserId ],
      },
      name: {
        contains: name,
        mode: "insensitive", // for case-insensitive search
      },
    },
    select: {
      id: true,
      name: true,
      avatar: {
        select: {
          url: true,
        },
      },
    },
  });

  const result = users.map(({ id, name, avatar }) => ({
    id,
    name,
    avatar: avatar?.url || null,
  }));

  return res.status(200).json({
    success: true,
    users: result,
  });
});


const sendFriendRequest = TryCatch(async (req, res, next) => {
  const { userId } = req.body;

  if (!userId) {
    return next(new ErrorHandler("userId is required", 400));
  }

  // 1. Check if request already exists (either direction)
  const existingRequest = await prisma.chatRequest.findFirst({
    where: {
      OR: [
        { senderId: req.user.id, receiverId: userId },
        { senderId: userId, receiverId: req.user.id }
      ]
    }
  });

  if (existingRequest) {
    return next(new ErrorHandler("Request already sent", 400));
  }

  // 2. Create request
  await prisma.chatRequest.create({
    data: {
      sender: { connect: { id: senderId } },
      receiver: { connect: { id: userId } }
    }
  });

  // 3. Emit socket event (assuming setup is correct)
  emitEvent(req, NEW_REQUEST, [userId]);

  // 4. Respond
  res.status(200).json({
    msg: "Friend request sent successfully"
  });
});





export {newUser,login,getMyProfile,logout,searchUser,sendFriendRequest}