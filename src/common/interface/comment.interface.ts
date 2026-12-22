import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { IPost, IReaction } from "./post.interface";

export interface IComment {
  _id?: mongoose.Types.ObjectId; 
  assetsId?: string;
  folderId?: string;
  content: string;
  attachments: string[];
  mentions?: mongoose.Types.ObjectId[] | IUser[];
  reactions?: IReaction[];

  createdBy: mongoose.Types.ObjectId | IUser;
  postId: mongoose.Types.ObjectId | IPost;
  commentId?: mongoose.Types.ObjectId | IComment | null;
  createdAt?: Date;
  updatedAt?: Date;
}