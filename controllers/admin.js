import jwt from "jsonwebtoken"
import { TryCatch } from "../middleware/error.js";
import prisma from "../prisma/connector.js";
import { ErrorHandler } from "../utils/utility.js";

const adminLogin = TryCatch(async (req, res, next) => {
    const { secretKey } = req.body

    const isMatched = secretKey === process.env.ADMIN_SECRET_KEY
    if (!isMatched) {
        return next(new ErrorHandler("Only admin can access the route", 401));
    }


    const token = jwt.sign(secretKey, process.env.JWT_SECRET)
    return res.status(200).cookie("chat_admin_token", token, {
        maxAge: 15 * 60 * 1000,
        httpOnly: true,
        secure: true,
        sameSite: "none"
    }).json({
        success: true,
        message: "Authentication successfull"
    })
})


const getAdminData=TryCatch(async (req,res,next)=>{
    return res.status(200).json({
        admin:true
    })

})



const adminLogout = TryCatch(async (req, res, next) => {
    return res.status(200).cookie("chat_admin_token", " ", {
        maxAge: 0,
        httpOnly: true,
        secure: true,
        sameSite: "none"
    }).json({
        success: true,
        message: "Logged out successfull"
    })
})

const allUsers = TryCatch(async (req, res, next) => {
    const users = await prisma.user.findMany({
        include: {
            avatar: {
                select: {
                    url: true,
                },
            },
        },
    });

    const transformedUsers = await Promise.all(
        users.map(async ({ name, username, avatar, id }) => {
            const [groups, friends] = await Promise.all([
                prisma.chat.count({
                    where: {
                        groupChat: true,
                        members: {
                            some: {
                                userId: id,
                            },
                        },
                    },
                }),
                prisma.chat.count({
                    where: {
                        groupChat: false,
                        members: {
                            some: {
                                userId: id,
                            },
                        },
                    },
                }),
            ]);

            return {
                id,
                name,
                username,
                avatar: avatar?.url || null,
                groups,
                friends,
            };
        })
    );

    return res.status(200).json({
        status: "success",
        users: transformedUsers,
    });
});



const allChats = TryCatch(async (req, res, next) => {
    const chats = await prisma.chat.findMany({
        include: {
            creator: {
                select: {
                    name: true,
                    avatar: {
                        select: {
                            url: true,
                        },
                    },
                },
            },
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

    const transformedChats = await Promise.all(
        chats.map(async (chat) => {
            const totalMessages = await prisma.message.count({
                where: {
                    chatId: chat.id,
                },
            });

            const memberUsers = chat.members.map((m) => m.user);

            return {
                id: chat.id,
                groupChat: chat.groupChat,
                name: chat.name,
                avatar: memberUsers.slice(0, 3).map((member) => member.avatar?.url || null),
                members: memberUsers.map((member) => ({
                    id: member.id,
                    name: member.name,
                    avatar: member.avatar?.url || null,
                })),
                creator: {
                    name: chat.creator?.name || "None",
                    avatar: chat.creator?.avatar?.url || "",
                },
                totalMembers: memberUsers.length,
                totalMessages,
            };
        })
    );

    return res.status(200).json({
        status: "success",
        chats: transformedChats,
    });
});


const allMessages = TryCatch(async (req, res, next) => {
    const messages = await prisma.message.findMany({
        include: {
            sender: {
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
            chat: {
                select: {
                    id: true,
                    groupChat: true,
                },
            },
        },
    });

    const transformationChats = messages.map(
        ({ content, attachments, id, sender, createdAt, chat }) => ({
            id,
            attachments,
            content,
            createdAt,
            chat: chat.id,
            groupChat: chat.groupChat,
            sender: {
                id: sender.id,
                nmae: sender.name,
                avatar: sender.avatar.url
            }


        })
    )

    return res.status(200).json({
        success: true,
        messages: transformationChats
    });
});


const getDashboardStats = TryCatch(async (req, res, next) => {

    const [groupChatsCount, usersCount, messagesCount, totalChatsCount] = await Promise.all([
        prisma.chat.count({ where: { groupChat: true } }),
        prisma.user.count(),
        prisma.message.count(),
        prisma.chat.count()
    ]);

    const today = new Date();
    const last7days = new Date();
    last7days.setDate(today.getDate() - 6); // 7 days including today

    const last7daysMessages = await prisma.message.findMany({
        where: {
            createdAt: {
                gte: last7days,
                lte: today
            },
        },
        select: {
            createdAt: true,
        },
    });

    const dayInMilliseconds = 1000 * 60 * 60 * 24;
    const messages = new Array(7).fill(0);

    last7daysMessages.forEach((msg) => {
        const timeDiff = today.getTime() - msg.createdAt.getTime();
        const index = 6 - Math.floor(timeDiff / dayInMilliseconds);
        if (index >= 0 && index < 7) {
            messages[index]++;
        }
    });

    const stats = {
        groupChatsCount,
        usersCount,
        messagesCount,
        totalChatsCount,
        messagesChart: messages,
    };

    return res.status(200).json({
        success: true,
        stats,
    });
});

export { allUsers, allChats, allMessages, getDashboardStats, adminLogin, adminLogout,getAdminData }