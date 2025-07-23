import { faker, simpleFaker } from "@faker-js/faker"
import prisma from "../prisma/connector.js"



const createSingleChats = async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true },
    });

    const chatsPromise = [];

    for (let i = 0; i < users.length; i++) {
      for (let j = i + 1; j < users.length; j++) {
        const user1 = users[i];
        const user2 = users[j];

        const chatPromise = prisma.chat.create({
          data: {
            name: faker.lorem.words(2),
            groupChat: false,
            creator: { connect: { id: user1.id } }, // or user2.id, doesn’t matter
          },
        }).then(async (chat) => {
          // create ChatMember entries manually
          await prisma.chatMember.createMany({
            data: [
              { chatId: chat.id, userId: user1.id },
              { chatId: chat.id, userId: user2.id },
            ],
          });
        });

        chatsPromise.push(chatPromise);
      }
    }

    await Promise.all(chatsPromise);
    console.log("Single chats created successfully");
    res.status(201).json({ message: "Single chats created successfully" });
  } catch (error) {
    console.error("Error creating single chats:", error);
  }
};


const createGroupChats = async () => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true },
    });

    const numChats = 10;
    const chatsPromise = [];

    for (let i = 0; i < numChats; i++) {
      const numMembers = simpleFaker.number.int({
        min: 3,
        max: Math.min(users.length, 10),
      });

      const selectedUserIds = new Set();
      while (selectedUserIds.size < numMembers) {
        const randomIndex = Math.floor(Math.random() * users.length);
        selectedUserIds.add(users[randomIndex].id);
      }

      const memberIds = Array.from(selectedUserIds);

      const chatPromise = prisma.chat.create({
        data: {
          name: faker.lorem.words(2),
          groupChat: true,
          creator: {
            connect: { id: memberIds[0] }, // first member as creator
          },
        },
      }).then(async (chat) => {
        // Create ChatMember entries
        const chatMembersData = memberIds.map((userId) => ({
          chatId: chat.id,
          userId,
        }));

        await prisma.chatMember.createMany({ data: chatMembersData });
      });

      chatsPromise.push(chatPromise);
    }

    await Promise.all(chatsPromise);
    console.log("Group chats created successfully");
    process.exit(0);
  } catch (error) {
    console.error("Error creating group chats:", error.message);
    process.exit(1);
  }
};


const createMessage = async () => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true },
    });

    const chats = await prisma.chat.findMany({
      select: { id: true },
    });

    const numMessages = 100;
    const messagesPromise = [];

    for (let i = 0; i < numMessages; i++) {
      const randomUser = users[Math.floor(Math.random() * users.length)];
      const randomChat = chats[Math.floor(Math.random() * chats.length)];

      messagesPromise.push(
        prisma.message.create({
          data: {
            content: faker.lorem.sentence(),
            chat: { connect: { id: randomChat.id } },
            sender: { connect: { id: randomUser.id } },
          },
        })
      );
    }

    await Promise.all(messagesPromise);
    console.log("Messages created successfully");
    process.exit(0);
  } catch (err) {
    console.error("Error creating messages:", err.message);
    process.exit(1);
  }
};


const createMessageInChat = async (chatId, numMessages ) => {
  try {
    if (!Number(chatId)) {
      throw new Error("chatId is required");
    }

    const users = await prisma.user.findMany({
      select: { id: true },
    });

    const messagePromise = [];

    for (let i = 0; i < numMessages; i++) {
      const randomUser = users[Math.floor(Math.random() * users.length)];

      messagePromise.push(
        prisma.message.create({
          data: {
            content: faker.lorem.sentence(),
            chat: {
              connect: { id: Number(chatId )},
            },
            sender: {
              connect: { id: randomUser.id },
            },
            createdAt: faker.date.recent(10), // optional: realistic message times
          },
        })
      );
    }

    await Promise.all(messagePromise);
    console.log(`${numMessages} messages created in chat ID ${chatId}`);
    process.exit(0);
  } catch (err) {
    console.error("Error creating messages:", err.message);
    process.exit(1);
  }
};


export{ createSingleChats, createGroupChats, createMessage ,createMessageInChat}