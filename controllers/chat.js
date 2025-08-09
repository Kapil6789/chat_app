import { TryCatch } from "../middleware/error.js";
import { ErrorHandler } from "../utils/utility.js";
import { emitEvent } from "../utils/features.js";
import { ALERT, REFETCH_CHATS, NEW_ATTACHMENT, NEW_MESSAGE_ALERT } from "../constants/events.js";
import prisma from "../prisma/connector.js";
import { otherMember } from "../lib/helper.js";
import { deleteFilesFromCloudinary } from "../utils/features.js"

const newGroupChat = TryCatch(async (req, res, next) => {
    const { name, members } = req.body;
    if (!Array.isArray(members) || members.length < 2) {
        return next(new ErrorHandler("At least two group members required", 400));
    }
    if (!req.user || !req.user.id) {
        return next(new ErrorHandler("Authentication required", 401));
    }

    // 1. Create the chat
    const chat = await prisma.chat.create({
        data: {
            name,
            groupChat: true,
            creatorId: req.user.id
        }
    });

    // 2. Add all members (including creator) to ChatMember
    const allMembers = [...members, req.user.id];
    await prisma.chatMember.createMany({
        data: allMembers.map(userId => ({
            chatId: chat.id,
            userId: Number(userId)
        }))
    });


    emitEvent(req, ALERT, allMembers, `Welcome to ${name} group chat`)
    emitEvent(req, REFETCH_CHATS, members)

    res.status(201).json({
        success: true,
        message: "group chat created"
    });
});




const getMyChat = TryCatch(async (req, res, next) => {
    const chats = await prisma.chat.findMany({
        where: {
            members: {
                some: {
                    userId: req.user.id,
                },
            },
        },
        select: {
            id: true,
            name: true,
            groupChat: true,
            members: {
                select: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            avatar: {
                                select: {
                                    url: true,
                                    public_id: true,
                                },
                            },
                        },
                    },
                },
            },
        },
    });

    const transformationChats = chats.map(({ id, name, groupChat, members }) => {
        const otherMembers = otherMember(members, req.user)
        return {
            id,
            groupChat,
            avatar: groupChat
                ? members.slice(0, 3).map(member => member.user.avatar?.url)
                : [otherMembers?.user.avatar?.url || null],
            name: groupChat ? name : otherMember.name,

            members: members
                .filter(current => current.user.id !== req.user.id)
                .map(current => current.user.id)
        }
    })

    res.status(201).json({
        success: true,
        message: transformationChats
    });

})



const getMyGroups = TryCatch(async (req, res, next) => {
    const chats = await prisma.chat.findMany({
        where: {
            members: {
                some: {
                    userId: req.user.id,
                },
            },
        },
        select: {
            id: true,
            name: true,
            groupChat: true,
            members: {
                select: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            avatar: {
                                select: {
                                    url: true,
                                    public_id: true,
                                },
                            },
                        },
                    },
                },
            },
        },
    });

    const groups = chats.map(({ members, id, groupChat, name }) => ({
        id,
        groupChat,
        name,
        avatar: members.slice(0, 3).map(member => member.user.avatar?.url)


    }));

    res.status(200).json({
        success: true,
        groups
    });
})



const addMembers = TryCatch(async (req, res, next) => {
    const { chatId, members } = req.body

    console.log(req.body)
    const chat = await prisma.chat.findUnique({ where: { id: Number(chatId) } })
    console.log(chat)

    if (!chat) return next(new ErrorHandler("chat not found", 404))
    if (!chat.groupChat) return next(new ErrorHandler("this is not a group chat", 404))
    if (chat.creatorId.toString() !== req.user.id.toString()) return (new ErrorHandler("You are not allowed to add member", 403))


    // Get existing members
    const existingMembers = await prisma.chatMember.findMany({
        where: { chatId: chat.id },
        select: { userId: true }
    });
    const existingIds = new Set(existingMembers.map(m => m.userId));

    console.log(existingMembers)

    // Filter out already-added members
    const newMembers = members
        .map(Number)
        .filter(userId => !existingIds.has(userId));

    if (newMembers.length > 100) return next(new ErrorHandler("you can not add more than 100 members", 400))

    await prisma.chatMember.createMany({
        data: newMembers.map(userId => ({
            chatId: chat.id,
            userId
        }))
    });

    emitEvent(req, ALERT, newMembers, `${newMembers.length} member(s) added to the group`);
    emitEvent(req, REFETCH_CHATS, newMembers);

    return res.status(200).json({
        success: true,
        message: "Members added successfully"
    })
})



const removeMembers = TryCatch(async (req, res, next) => {
    const { userId, chatId } = req.body

    const [chat, userThatWillBeRemoved] = await Promise.all([
        prisma.chat.findUnique({ where: { id: Number(chatId) } }),
        prisma.user.findUnique({ where: { id: Number(userId) } })
    ])


    if (!chat) return next(new ErrorHandler("chat not found", 404))
    if (!chat.groupChat) return next(new ErrorHandler("this is not a group chat", 404))
    if (chat.creatorId.toString() !== req.user.id.toString()) return (new ErrorHandler("You are not allowed to add member", 403))

    if (!userThatWillBeRemoved) return next(new ErrorHandler("user not found", 404))

    const member = await prisma.chatMember.findFirst({
        where: {
            chatId: Number(chatId),
            userId: Number(userId)
        }
    })



    if (!member) return next(new ErrorHandler("this user is not a member of this group", 404))

    await prisma.chatMember.delete({
        where: {
            id: member.id
        }
    })

    emitEvent(req, ALERT, [userId], `${userThatWillBeRemoved.name} has been removed from the group }`)
    emitEvent(req, REFETCH_CHATS, [userId])

    return res.status(200).json({
        success: true,
        message: "Member removed successfully"
    })
})

const leaveGroup = TryCatch(async (req, res, next) => {
    const chatId = Number(req.params.id);

    const chat = await prisma.chat.findUnique({
        where: { id: chatId },
        include: {
            members: true // members assumed to have userId
        }
    });

    if (!chat) return next(new ErrorHandler("Chat not found", 404));
    if (!chat.groupChat) return next(new ErrorHandler("This is not a group chat", 400));

    const currentUserId = req.user.id.toString();

    const remainingMembers = chat.members.filter(
        (member) => member.userId.toString() !== currentUserId
    );

    if (remainingMembers.length === 0) {
        // Optionally delete the chat if no members remain
        await prisma.chat.delete({ where: { id: chat.id } });
        return res.status(200).json({
            success: true,
            message: "You left the group. Group deleted because no members remain."
        });
    }

    // If the user leaving is the group creator, assign a new creator
    if (chat.creatorId.toString() === currentUserId) {
        const randomIndex = Math.floor(Math.random() * remainingMembers.length);
        const newCreator = remainingMembers[randomIndex];
        await prisma.chat.update({
            where: { id: chat.id },
            data: { creatorId: newCreator.userId }
        });
    }

    // Remove user from chat
    await prisma.chatMember.deleteMany({
        where: {
            chatId: chat.id,
            userId: req.user.id
        }
    });

    const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { name: true }
    });

    const memberIds = remainingMembers.map(m => m.userId);

    emitEvent(req, ALERT, memberIds, `User ${user.name} has left the group`);
    emitEvent(req, REFETCH_CHATS, memberIds);

    return res.status(200).json({
        success: true,
        message: "You have left the group"
    });
});



const sendAttachment = TryCatch(async (req, res, next) => {
    const { chatId } = req.body;
    const chatIdNum = Number(chatId);
    if (!chatIdNum) return next(new ErrorHandler("Invalid chatId", 400));
    const files = req.files || [];
    if (files.length < 1) return next(new ErrorHandler("please provide attachments", 404));
    if(files.length>5) return next(new ErrorHandler("files can't be more than 5"))

    const [chats, me] = await Promise.all([
        prisma.chat.findUnique({
            where: { id: chatIdNum },
            select: {
                members: {
                    select: {
                        userId: true
                    }
                }
            }
        }),
        prisma.user.findUnique({ where: { id: Number(req.user.id) }, select: { id: true, name: true } })
    ]);



    // Build attachments data for nested create
    const attachmentsData = files
        .filter(file => file.url || file.path) // Only include files with a valid url/path
        .map(file => ({
            url: file.url || file.path, // Use whichever is available
            publicId: file.publicId || ""
        }));

    // Build message data for Prisma
    const messageForDb = {
        content: "",
        sender: { connect: { id: me.id } },
        chat: { connect: { id: chatIdNum } },
        ...(attachmentsData.length > 0 && { attachments: { create: attachmentsData } })
    };

    const messageRealForTime = {
        ...messageForDb,
        senderId: { id: me.id, name: me.name }
    };

    const message = await prisma.message.create({
        data: messageForDb,
        include: {
            chat: true,
            attachments: true
        }
    });

    const memberIds = chats.members.map(m => m.userId);

    emitEvent(req, NEW_ATTACHMENT, memberIds, {
        chatId: chatIdNum,
        message: messageRealForTime
    });

    emitEvent(req, NEW_MESSAGE_ALERT, memberIds, {
        chatId: chatIdNum
    });

    res.status(200).json({
        success: true,
        message: message
    });
});

const getChatDetails = TryCatch(async (req, res, next) => {
    const { id } = req.params;
    if (!id) return next(new ErrorHandler("Chat ID is required", 400));

    let chat;
    if (req.query.populate === "true") {
        chat = await prisma.chat.findUnique({
            where: { id: Number(id) },
            include: {
                members: {
                    select: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                avatar: {
                                    select: {
                                        url: true,
                                    }
                                }
                            }
                        }
                    }
                },

            }

        });

    }
    else {

        chat = await prisma.chat.findUnique({
            where: { id: Number(id) },
            include: {
                members: {
                    select: {
                        user: {
                            select: {
                                id: true
                            }
                        }
                    }
                }
            }
        });
    }

    if (!chat) return next(new ErrorHandler("Chat not found", 404));

    res.status(200).json({
        success: true,
        chat
    });
})


const renameGroup = TryCatch(async (req, res, next) => {
    const chatId = Number(req.params.id);
    const { name } = req.body

    const chat = await prisma.chat.findUnique({
        where: { id: chatId },
        include: {
            members: true // members assumed to have userId
        }
    });
    console.log(chat)
    if (!chat) return next(new ErrorHandler("chat not found", 404))

    if (!chat.groupChat) return next(new ErrorHandler("this is not a group chat", 404))

    if (chat.creatorId.toString() !== req.user.id.toString()) return next(new ErrorHandler("you are not allowed to rename the group", 403))

    chat.name = name
    await prisma.chat.update({
        where: { id: chatId },
        data: { name }
    });

    emitEvent(req, REFETCH_CHATS, chat.members)

    return res.status(200).json({
        success: true,
        message: "group renamed successfully"
    })

})


const deleteChat = TryCatch(async (req, res, next) => {
    const chatId = Number(req.params.id)

    const chat = await prisma.chat.findUnique({
        where: {
            id: chatId
        },
        includes: {
            members: true
        }
    })

    if (!chat) return next(new ErrorHandler("chat not found", 404))

    const members = chat.members
    if (chat.groupChat && chat.creatorId !== req.user) {
        return next(new ErrorHandler("You are not allowed to delete the group", 403))
    }
    if (!chat.groupChat && !chat.members.includes(req.user.toString())) {
        return next(new ErrorHandler("You are not allowed to delete the chat", 403))
    }
    //delete the chat attachements files from cloudinary

    const messageWithAttachments = await prisma.message.findFirst({
        where: {
            chatId: chatId,
            attachments: {
                some: {} // ✅ non-empty attachments
            }
        },
        include: {
            attachments: true
        }
    });

    const public_ids = []

    messageWithAttachments.forEach(({ attachments }) => {
        attachments.forEach(({ public_id }) => {
            public_ids.push(public_id)
        })
    })

    await Promise.all([deleteFilesFromCloudinary(public_ids)], chat.deleteMany(), message.delete({ chat: chatId }))

    emitEvent(req, REFETCH_CHATS, members)
    return res.json({
        success: "true",
        message: "chat delete successfully"
    })

})


const getMessages = TryCatch(async (req, res, next) => {
    const chatId = parseInt(req.params.id)
    const { page = 1} = req.query
     const limit = 10 
     const skip=(page-1)*limit
    const [messages, totalMessages] = await Promise.all([
      prisma.message.findMany({
    where: {
      chatId: chatId,
    },
    orderBy: {
      createdAt: 'desc',
    },
    skip: skip,
    take: limit,
    include: {
      sender: {
        select: {
          name: true,
          avatar: true,
        },
      },
    },
  }),
  prisma.message.count({
    where: {
      chatId: chatId,
    },
  }),
]);
const totalPages=Math.ceil(totalMessages/limit)
console.log(totalMessages)

res.json({
    success:true,
    messages:messages.reverse(),
    totalPages

})
})



export { newGroupChat, getMyChat, getMyGroups, addMembers, removeMembers, leaveGroup, sendAttachment, getChatDetails, renameGroup, deleteChat ,getMessages};