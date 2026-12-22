import mongoose from "mongoose";
import { AccountStatusEnum, GENDERENUM, ProvideEnum, ROLEENUM } from "../enum/index";

export interface IUser {
   _id?: mongoose.Types.ObjectId; 
  status: AccountStatusEnum;
  changeStatusAt: Date;
    firstname: string;
    lastname: string;
    username?: string;
    email: string;
    password: string;
    phone?: string;
    DOB?: Date;
    confirmEmail?: Date;
    image?: string;
    coverImage: string[];
    gender: GENDERENUM;
    role: ROLEENUM;
    provider: ProvideEnum;
    changeCredtialsTime?: Date;
  friends: mongoose.Types.ObjectId[]|IUser[];
    followers: mongoose.Types.ObjectId[];
    following: mongoose.Types.ObjectId[];
    createdAt?: Date;
    updatedAt?: Date;
    isPrivate: boolean;
}