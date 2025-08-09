import { userSocketIds } from "../index.js"


 const otherMember=(members,user)=>{
    return(
        members.find((member)=>member.user.id !==user.id)
    )
}


 const getSocket=(users)=>{
    return users.map((user)=>userSocketIds.get(user.id.toString()))

}

export const getBase64=(file)=>{
    return `data:${file.mimetype};base64,${file.buffer.toString("base64")}`
}


export {otherMember,getSocket}