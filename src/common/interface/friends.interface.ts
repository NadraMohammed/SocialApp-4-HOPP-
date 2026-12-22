import mongoose from "mongoose";

import { IUser } from "./user.interface";
import { FriendReqEnum } from "../enum";

export interface IFriendReq {


  senderId: mongoose.Types.ObjectId|IUser;
    receiverId: mongoose.Types.ObjectId|IUser;
    createdAt?: Date;
    updatedAt?: Date;
    note?:string
    status:FriendReqEnum


}