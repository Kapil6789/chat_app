import {body,validationResult,check,param} from "express-validator"
import { ErrorHandler } from "../utils/utility.js"

const registerValidator= (req,res,next) =>[
    body("name","Please enter name").notEmpty(),
    body("username","Please enter username").notEmpty(),
    body("bio","Please enter bio").notEmpty(),
    body("password","Please enter password").notEmpty(),
    check("avatar","Please upload avatar").notEmpty()
]


const loginValidator= (req,res,next) =>[
    body("username","Please enter username").notEmpty(),
    body("password","Please enter password").notEmpty()
]

const newGroupValidator= (req,res,next) =>[
    body("name","Please enter Name").notEmpty(),
    body("members").notEmpty().withMessage("Please Enter Member").isArray({min:2,max:100}).withMessage("Members must be 2-100")
]


const addMemberValidator= (req,res,next) =>[
    body("chatId","Please enter chatId").notEmpty(),
    body("members").notEmpty().isArray({min:1,max:97}).withMessage("Members must be 1-97")
]


const removeMemberValidator= (req,res,next) =>[
    body("chatId","Please enter chatId").notEmpty(),
        body("userId","Please enter userId").notEmpty()
]



const sendAttachmentValidator= (req,res,next) =>[
    body("chatId","Please enter chatId").notEmpty()
        // check("files").notEmpty().withMessage("Please attach attachments").isArray({min:1,max:5}).withMessage("Members must be 1-5")

]



const chatIdValidator= (req,res,next) =>[
    param("id","Please enter chatId").notEmpty(),

]

const renameValidator= (req,res,next) =>[
    param("id","Please enter chatId").notEmpty(),
    body("name","Please enter name").notEmpty(),

]

const sendRequestValidator= (req,res,next) =>[
    body("userId","Please enter User Id").notEmpty(),

]

const acceptRequestValidator= (req,res,next) =>[
    body("requestId","Please enter request Id").notEmpty(),
    body("accept","Please enter status").notEmpty(),

]

const adminLoginValidation=(req,res,next)=>[
    body("secretKey","please enter secret key").notEmpty()
]

const validateHandler = (req, res, next) => {
  const error = validationResult(req);

  if (error.isEmpty()) return next();

  const errorMessage = error.array().map((err) => err.msg).join(", ");

  return next(new ErrorHandler(errorMessage, 400)); // correct usage
};


export {registerValidator,validateHandler,loginValidator,
    newGroupValidator,addMemberValidator,removeMemberValidator,
    sendAttachmentValidator, chatIdValidator,renameValidator,sendRequestValidator,acceptRequestValidator,adminLoginValidation}