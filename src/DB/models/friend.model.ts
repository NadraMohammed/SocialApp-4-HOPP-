import mongoose, { HydratedDocument } from "mongoose";
import { IFriendReq } from "../../common/interface";
import { FriendReqEnum } from "../../common/enum";

const friendSchema = new mongoose.Schema<IFriendReq>(
  {
    note: { type: String, minLength: 5, maxlength: 5000 },
    senderId: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    receiverId: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    status: {
      type: Number,
      default: FriendReqEnum.PENDING,
    
      enum: Object.values(FriendReqEnum).filter((v) => typeof v === "number"),
    },
  },
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
  }
);

export const FriendModel =
  mongoose.models.Friend || mongoose.model<IFriendReq>("Friend", friendSchema);
export type HFriend = HydratedDocument<IFriendReq>;