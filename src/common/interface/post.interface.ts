import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { PrivacyEnum, ReactionEnum } from "../enum/post.enum";

export interface IReaction {
    _id?: mongoose.Types.ObjectId;
    createdAt?: Date;
    updatedAt?: Date;
    createdBy: mongoose.Types.ObjectId | IUser; 
    reaction: ReactionEnum;
}

export interface IPost {
    _id?: mongoose.Types.ObjectId; 
    createBy: mongoose.Types.ObjectId | IUser;
    content: string;
    attachments: string[];
    mentions?: mongoose.Types.ObjectId[] | IUser[];
    sharedBy: mongoose.Types.ObjectId[] | IUser[];
    allowShare: boolean;
    reactions: IReaction[]; 
    privacy: PrivacyEnum;
    folderId?: string; 
    createdAt?: Date;
    updatedAt?: Date;
}