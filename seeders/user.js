import { faker, simpleFaker } from "@faker-js/faker"
import prisma from "../prisma/connector.js"
const createUser = async (numUsers) => {
    try {
        const userPromise = []
        for (let i = 0; i < numUsers; i++) {
            const tempUser = await prisma.user.create({
                data: {
                    name: faker.person.fullName(),
                    username: faker.internet.username(),
                    password: "password",
                    avatar: {
                        create: {
                            url: faker.image.avatar(),
                            public_id: faker.system.fileName()
                        }
                    }
                }
            })
            userPromise.push(tempUser)
        }
        await Promise.all(userPromise)
        console.log("user created", numUsers)
        process.exit(1)
    }
    catch (err) {
        console.log("error", err)
        process.exit(1)

    }
}



export { createUser}