import mongoose from "mongoose";
import { IReaction } from "../../../common/interface/post.interface";
import { ReactionEnum } from "../../../common/enum";

export const reactionSchema = new mongoose.Schema<IReaction>(
  {
    createdBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    reaction: {
      type: Number,
      enum: ReactionEnum,
      default: ReactionEnum.LIKE,
    },
  },
  {
    timestamps: true,
    strictQuery: true,
    autoIndex: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
  }
);