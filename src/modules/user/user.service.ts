import { friendRepository, userRepository } from "../../common/repository/index";
import { NotfoundException, BadException, ConflictException } from "../../common/exception/index";
import mongoose from "mongoose";
import { cloudService } from "../../common/service";
import { HUser } from "../../DB/models";
import { IFile } from "../../common/types";
import { IFriendReq, IUser } from "../../common/interface";
import { sendFriendReq } from "./dto/user.dto";
import { FriendReqEnum } from "../../common/enum";

export class UserService {
  private userRepository = userRepository;
  private cloudService = cloudService;
  private friendRepository = friendRepository;

  async profileImage(
    { ContentType, Originalname }: { ContentType: string; Originalname: string }, 
    user: HUser
  ): Promise<{ user: IUser; url: string; Key: string; ContentType: string }> {
    const oldImageKey = user.image;
    const uploaded = await this.cloudService.createPreSignedUploadAsset({
      Originalname,
      ContentType,
      folder: `User/${user._id.toString()}/profile`,
    });

    user.image = uploaded.Key;
    await user.save();

    if (oldImageKey) {
      try { await this.cloudService.deleteAsset({ key: oldImageKey }); } catch (err) {}
    }

    return { user: user.toJSON(), url: uploaded.url, Key: uploaded.Key, ContentType: uploaded.ContentType };
  }

  async profileCoverImage(file: IFile, user: HUser): Promise<IUser> {
    if (!file) throw new BadException("No cover image provided");

    const oldCover = (user.coverImage as unknown as string[]) ?? [];
    const key = await this.cloudService.uploadAsset({
      files: file,
      folder: `User/${user._id.toString()}/profile/cover`,
    });

    user.coverImage = [key] as any; 
    await user.save();

    if (oldCover.length) {
      try { await this.cloudService.deleteAssets({ keys: oldCover }); } catch (err) {}
    }

    return user.toJSON();
  }

  async getProfile(userId: string, viewerId?: string) {
    const user = await this.userRepository.findById({ id: new mongoose.Types.ObjectId(userId) });
    if (!user) throw new NotfoundException("User not found");

    if (user.isPrivate && userId !== viewerId) {
      return {
        firstname: user.firstname,
        lastname: user.lastname,
        image: user.image,
        isPrivate: user.isPrivate,
        message: "This account is private"
      };
    }
    return user; 
  }

  async updateProfile(userId: string, data: any) {
    const user = await this.userRepository.findByIdAndUpdate({
      id: new mongoose.Types.ObjectId(userId),
      update: { $set: data }, 
      options: { new: true, runValidators: true } 
    });
    if (!user) throw new NotfoundException("User not found");
    return user;
  }

  async followUser(myId: string, targetId: string) {
    if (myId === targetId) throw new BadException("You can't follow yourself");
    
    const targetUser = await this.userRepository.findById({ id: new mongoose.Types.ObjectId(targetId) });
    if (!targetUser) throw new NotfoundException("Target user not found");

    await this.userRepository.findByIdAndUpdate({
      id: new mongoose.Types.ObjectId(myId),
      update: { $addToSet: { following: targetId } }
    });
    
    await this.userRepository.findByIdAndUpdate({
      id: new mongoose.Types.ObjectId(targetId),
      update: { $addToSet: { followers: myId } }
    });

    return { message: "Followed successfully" };
  }

  async unfollowUser(myId: string, targetId: string) {
    await this.userRepository.findByIdAndUpdate({
      id: new mongoose.Types.ObjectId(myId),
      update: { $pull: { following: targetId } }
    });
    
    await this.userRepository.findByIdAndUpdate({
      id: new mongoose.Types.ObjectId(targetId),
      update: { $pull: { followers: myId } }
    });

    return { message: "Unfollowed successfully" };
  }

  async searchUsers(searchTerm: string) {
    return await this.userRepository.find({
      filter: {
        $or: [
          { firstname: { $regex: searchTerm, $options: "i" } },
          { lastname: { $regex: searchTerm, $options: "i" } }
        ]
      },
      options: { limit: 10 }
    });
  }

  async sendFriendReq({ note, receiverId }: sendFriendReq, user: HUser): Promise<IFriendReq> {
    if (receiverId.toString() === user._id.toString()) {
      throw new ConflictException("You cannot send friend request to yourself");
    }
    
    const receiver = await this.userRepository.findOne({ filter: { _id: receiverId } });
    if (!receiver) throw new NotfoundException("Invalid account");

    const checkRequestDuplicate = await this.friendRepository.findOne({
      filter: {
        senderId: { $in: [user._id, receiverId] },
        receiverId: { $in: [user._id, receiverId] }
      }
    });
    
    if (checkRequestDuplicate) throw new ConflictException("Request already exist");

    const request = await this.friendRepository.create({
      data: { senderId: user._id, receiverId: receiver._id, note }
    });
    return request.toJSON();
  }


  async acceptFriendReq(FriendReqId: string, user: HUser): Promise<IFriendReq> {
    const Req = await this.friendRepository.findOneAndUpdate({
      filter: {
        _id: new mongoose.Types.ObjectId(FriendReqId),
        status: FriendReqEnum.PENDING,
        receiverId: user._id
      },
      update: { status: FriendReqEnum.ACCEPTED },
      options: { new: true }
    });

    if (!Req) throw new NotfoundException("Invalid friend request or already accepted");

 
    await Promise.all([
      this.userRepository.updateOne({
        filter: { _id: Req.senderId },
        update: { $addToSet: { friends: Req.receiverId } }
      }),
      this.userRepository.updateOne({
        filter: { _id: Req.receiverId },
        update: { $addToSet: { friends: Req.senderId } }
      })
    ]);

    return Req.toJSON();
  }

  
  async cancelFriendReq(FriendReqId: string, user: HUser): Promise<{ message: string }> {
    const Req = await this.friendRepository.findOneAndDelete({
      filter: {
        _id: new mongoose.Types.ObjectId(FriendReqId),
        status: FriendReqEnum.PENDING,
        $or: [{ senderId: user._id }, { receiverId: user._id }]
      }
    });

    if (!Req) throw new NotfoundException("Invalid friend request");

    return { message: "Friend request cancelled successfully" };
  }
}