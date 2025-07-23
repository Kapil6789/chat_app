

 const otherMember=(members,user)=>{
    return(
        members.find((member)=>member.user.id !==user.id)
    )
}

export {otherMember}