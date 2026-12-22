import mongoose from "mongoose";
import { IPost } from "../../common/interface/post.interface";
import { PrivacyEnum } from "../../common/enum";
import { reactionSchema } from "./schemas/reaction.schema";

const postSchema = new mongoose.Schema<IPost>(
  {
    sharedBy: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    mentions: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    allowShare: { type: Boolean, default: true },
    attachments: [String],
    content: {
      type: String,
      required: function (this: IPost) {
        return !this.attachments?.length;
      },
    },
    createBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    reactions: [reactionSchema],
    privacy: {
      type: Number,
      enum: PrivacyEnum,
      default: PrivacyEnum.PUBLIC,
    },
    folderId: { type: String },
  },
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
  }
);

postSchema.virtual("comments", {
  ref: "Comment",
  localField: "_id",
  foreignField: "postId",
});

export const PostModel =
  mongoose.models.Post || mongoose.model<IPost>("Post", postSchema);