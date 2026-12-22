import mongoose, { HydratedDocument } from "mongoose";
import { IComment } from "../../common/interface/comment.interface";
import { reactionSchema } from "./schemas/reaction.schema";

const commentSchema = new mongoose.Schema<IComment>(
  {
    assetsId: { type: String },
    folderId: { type: String },
    createdBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    mentions: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    attachments: [String],
    content: {
      type: String,
      min: 5,
      max: 50000,
      required: function (this: IComment) {
        return !this.attachments?.length;
      },
    },
    reactions: [reactionSchema],
    postId: { type: mongoose.Types.ObjectId, ref: "Post", required: true },
    commentId: { type: mongoose.Types.ObjectId, ref: "Comment", default: null },
  },
  {
    timestamps: true,
    strictQuery: true,
    autoIndex: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
  }
);


commentSchema.virtual("replies", {
  localField: "_id",
  foreignField: "commentId",
  ref: "Comment",
  justOne: false,
});

commentSchema.virtual("repliesCount", {
  localField: "_id",
  foreignField: "commentId",
  ref: "Comment",
  count: true,
});

export const CommentModel =
  mongoose.models.Comment || mongoose.model<IComment>("Comment", commentSchema);
export type HComment = HydratedDocument<IComment>;