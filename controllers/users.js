import { emitEvent, sendToken, uploadFilesToCloudinary } from "../utils/features.js"
import prisma from "../prisma/connector.js"
import bcrypt from "bcrypt"
import { TryCatch } from "../middleware/error.js"
import { ErrorHandler } from "../utils/utility.js"
import { NEW_REQUEST } from "../constants/events.js"
import { otherMember } from "../lib/helper.js"

const newUser = TryCatch(async (req, res, next) => {

  const { name, username, password, bio } = req.body;

  const file=req.file

  if(!file) return next(new ErrorHandler("Please upload the avatar"))

    const result=await uploadFilesToCloudinary([file]) 

  if (!password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const avatar={
    public_id:result[0].public_id,
    url:result[0].url
  }

  const hashedPassword = await bcrypt.hash(String(password), 10);
  console.log(hashedPassword)
  const user = await prisma.user.create({
    data: {
      name: name,
      username: username,
      bio: bio,
      password: hashedPassword,
      avatar: avatar
    }
  })
  sendToken(res, user, 201, "user created")
})




const login = TryCatch(async (req, res, next) => {
  const { username, password } = req.body;

  const user = await prisma.user.findUnique({ where: { username } });

  if (!user) return next(new ErrorHandler("Invalid username or password", 401));

  const isMatch = await bcrypt.compare(String(password), user.password);

  if (!isMatch) return next(new ErrorHandler("Invalid username or password", 401));

  sendToken(res, user, 200, `Welcome back ${user.username}`);
});



const getMyProfile = TryCatch(async (req, res, next) => {
  const user = await prisma.user.findUnique({
    where: {
      id: req.user.id
    },
    select: {
      id: true,
      name: true,
      username: true,
      avatar: true
    }
  })
  res.status(200).json({
    success: true,
    user
  })
})


const logout = TryCatch(async (req, res, next) => {
  res.status(200).cookie("chat-token", "", {
    maxAge: 0,
    httpOnly: true,
    secure: true,
    sameSite: "none"
  }).json({
    message: "Logged out successfully"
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
        notIn: [...chattedUserIds, loggedInUserId],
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
      sender: { connect: { id: req.user.id } },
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

const acceptFriendRequest = TryCatch(async (req, res, next) => {
  const { requestId, accept } = req.body;

  if (!requestId && !accept) {
    return next(new ErrorHandler("requestId is required", 400));
  }

  // 1. Find the request
  const request = await prisma.chatRequest.findUnique({
    where: { id: requestId },
    include: {
      sender: true,
      receiver: true
    }
  });


  if (!request) {
    return next(new ErrorHandler("Friend request not found", 404));
  }

  // 2. Check if current user is the receiver
  if (request.receiverId !== req.user.id) {
    return next(new ErrorHandler("not authorized to accept the request", 403));
  }


  // 3. Check if already accepted
  if (request.status === "accepted") {
    return next(new ErrorHandler("Request already accepted", 400));
  }

  // 4. Update request status to accepted
  if (accept) {
    await prisma.chatRequest.update({
      where: { id: requestId },
      data: {
        status: "accepted"
      }
    });
  }
  else {
    await prisma.chatRequest.update({
      where: { id: requestId },
      data: {
        status: "rejected"
      }
    });
  }


  // 5. Emit socket event (e.g. notify sender)
  emitEvent(req, "REQUEST_ACCEPTED", [request.senderId]);

  // 6. Respond
  res.status(200).json({
    success: true,
    message: "Friend request accepted"
  });
});


const getMyNotification = TryCatch(async (req, res, next) => {
  const requests = await prisma.chatRequest.findMany({
    where: {
      receiverId: Number(req.user.id),
    },
    include: {
      sender: {
        select: {
          id: true,
          name: true,
          avatar: {
            select: {
              url: true
            }
          }
        },
      },
    },
  });

  console.log(req.user.id)
  const allRequest = requests.map(({ sender, id }) => ({
    id,
    sender: {
      id: sender.id,
      name: sender.name,
      avatar: sender.avatar?.url || null
    }
  }));

  return res.status(200).json({
    success: true,
    requests: allRequest
  });
});


const getMyFriends = TryCatch(async (req, res, next) => {
  const chatId = Number(req.query.chatId);

  // Fetch all 1-on-1 chats the user is in
  const chats = await prisma.chat.findMany({
    where: {
      groupChat: false,
      members: {
        some: {
          userId: req.user.id,
        },
      },
    },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatar: {
                select: {
                  url: true,
                },
              },
            },
          },
        },
      },
    },
  });

  // Get other members (i.e., "friends")
  const friends = chats.map(({ members }) => {
    const otherUser = members.find(
      (m) => m.user.id !== req.user.id
    )?.user;

    return {
      id: otherUser.id,
      name: otherUser.name,
      avatar: otherUser.avatar?.url || null,
    };
  });

  if (chatId) {
    // Fetch the chat with members
    const chat = await prisma.chat.findUnique({
      where: {
        id: chatId,
      },
      include: {
        members: true, // We need member user IDs to compare
      },
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      });
    }

    const memberIds = chat.members.map((m) => m.userId);

    const availableFriends = friends.filter(
      (friend) => !memberIds.includes(friend.id)
    );

    return res.status(200).json({
      success: true,
      friends: availableFriends,
    });
  }

  return res.status(200).json({
    success: true,
    friends,
  });
});


export { newUser, login, getMyProfile, logout, searchUser, sendFriendRequest, acceptFriendRequest, getMyNotification ,getMyFriends}