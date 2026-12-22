import { commentRepository, postRepository, userRepository } from "../../common/repository/index";
import { NotfoundException, ForbiddenException, BadException } from "../../common/exception/index";
import mongoose, { QueryFilter } from "mongoose";
import { IComment, IUser } from "../../common/interface";
import { CreateCommentDto, ReplyCommentDto } from "./dto/comment.dto";
import { IFile } from "../../common/types";
import { randomUUID } from "node:crypto";
import { cloudService } from "../../common/service/cloud.service";
import { postService } from "../post/post.service";

export class CommentService {
  private commentRepository = commentRepository;
  private postRepository = postRepository;
  private userRepository = userRepository;
  private cloudService = cloudService;

  private async validateMentions(mentions: string[] | undefined, user: IUser): Promise<void> {
    if (!mentions?.length) return;
    const existingMentions = await this.userRepository.find({
      filter: { _id: { $in: mentions }, friends: { $in: [user._id] } },
    });
    if (existingMentions.length !== mentions.length) {
      throw new NotfoundException("Some mentioned accounts don't exist or you are not friends");
    }
  }

  private async uploadCommentAttachments(files: IFile[], assetsId: string): Promise<string[]> {
    if (!files?.length) return [];
    return await this.cloudService.uploadAssets({ files, folder: `Post/${assetsId}/comments` });
  }

  async create(user: IUser, { postId, content, mentions }: CreateCommentDto["body"], files: IFile[] = []): Promise<IComment> {
    await postService.getPost(postId, user);
    await this.validateMentions(mentions, user);

    const assetsId = randomUUID();
    const attachments = await this.uploadCommentAttachments(files, assetsId);

    const comment = await this.commentRepository.createOne({
      data: { postId: new mongoose.Types.ObjectId(postId), content: content ?? "", mentions: mentions ?? [], createdBy: user._id, assetsId, folderId: assetsId, attachments },
    });

    return comment.toObject() as IComment;
  }

  async reply(user: IUser, { commentId, postId, content, mentions }: ReplyCommentDto["body"], files: IFile[] = []): Promise<IComment> {
    const parentComment = await this.commentRepository.findOne({
      filter: { _id: new mongoose.Types.ObjectId(commentId) },
      options: { populate: [{ path: "postId" }] },
    });

    if (!parentComment) throw new NotfoundException("Parent comment not found");

    await postService.getPost(postId, user);

    const parentPostId = (parentComment.postId as any)?._id ?? parentComment.postId;
    if (parentPostId.toString() !== postId.toString()) {
      throw new BadException("Parent comment doesn't belong to this post");
    }

    await this.validateMentions(mentions, user);

    const assetsId = randomUUID();
    const attachments = await this.uploadCommentAttachments(files, assetsId);

    const reply = await this.commentRepository.createOne({
      data: { postId: new mongoose.Types.ObjectId(postId), commentId: new mongoose.Types.ObjectId(commentId), content: content ?? "", mentions: mentions ?? [], createdBy: user._id, assetsId, folderId: assetsId, attachments },
    });

    return reply.toObject() as IComment;
  }

  async getPostComments(postId: string, user: IUser) {
    await postService.getPost(postId, user);
    return await this.commentRepository.find({
      filter: { postId: new mongoose.Types.ObjectId(postId), commentId: null },
      options: {
        sort: { createdAt: -1 },
        populate: [
          { path: "createdBy", select: "firstname lastname image" },
          { path: "replies", populate: { path: "createdBy", select: "firstname lastname image" } },
        ],
      },
    });
  }

  async getSingleComment(commentId: string) {
    const comment = await this.commentRepository.findById({
      id: new mongoose.Types.ObjectId(commentId),
      options: { populate: [{ path: "createdBy", select: "firstname lastname image" }] },
    });
    if (!comment) throw new NotfoundException("Comment not found");
    return comment;
  }

  async updateComment(user: IUser, commentId: string, data: { content?: string; mentions?: string[]; removeMentions?: string[]; removeAttachments?: string[]; }, files: IFile[] = []): Promise<IComment> {
    const comment = await this.commentRepository.findById({ id: new mongoose.Types.ObjectId(commentId) });
    if (!comment) throw new NotfoundException("Comment not found");

    if (comment.createdBy.toString() !== user._id!.toString()) {
      throw new ForbiddenException("You are not the owner of this comment");
    }

    await this.validateMentions(data.mentions, user);

    let newAttachments: string[] = [];
    if (files?.length) {
      const assetsId = randomUUID();
      newAttachments = await this.uploadCommentAttachments(files, assetsId);
    }

    let updatedAttachments: string[] = comment.attachments ?? [];
    if (data.removeAttachments?.length) {
      updatedAttachments = updatedAttachments.filter((att) => !data.removeAttachments?.includes(att));
    }
    updatedAttachments = [...updatedAttachments, ...newAttachments];

    let updatedMentions = (comment.mentions as any[])?.map((m) => m._id ? m._id.toString() : m.toString()) ?? [];
    if (data.removeMentions?.length) {
      updatedMentions = updatedMentions.filter((m: string) => !data.removeMentions?.includes(m));
    }
    if (data.mentions?.length) {
      updatedMentions = [...new Set([...updatedMentions, ...data.mentions])];
    }

    const finalContent = data.content ?? comment.content;
    if (!finalContent && !updatedAttachments.length) {
      throw new BadException("Comment must have content or at least one attachment");
    }

    const updated = await this.commentRepository.findByIdAndUpdate({
      id: new mongoose.Types.ObjectId(commentId),
      update: {
        $set: {
          ...(data.content !== undefined && { content: data.content }),
          mentions: updatedMentions,
          attachments: updatedAttachments,
        },
      } as QueryFilter<IComment>,
      options: { new: true },
    });

    return updated!.toObject() as IComment;
  }

  async deleteComment(user: IUser, commentId: string) {
    const comment = await this.commentRepository.findById({ id: new mongoose.Types.ObjectId(commentId) });
    if (!comment) throw new NotfoundException("Comment not found");

    const post = await this.postRepository.findById({ id: comment.postId as mongoose.Types.ObjectId });

    const isCommentOwner = comment.createdBy.toString() === user._id!.toString();
    const isPostOwner = post && post.createBy.toString() === user._id!.toString();

    if (!isCommentOwner && !isPostOwner) {
      throw new ForbiddenException("You don't have permission to delete this comment");
    }

    const replies = await this.commentRepository.find({ filter: { commentId: comment._id } });
    for (const reply of replies) {
      await this.commentRepository.findByIdAndDelete({ id: reply._id });
    }

    await this.commentRepository.findByIdAndDelete({ id: new mongoose.Types.ObjectId(commentId) });

    if (comment.attachments?.length) {
      try {
        await this.cloudService.deleteAssets({ keys: comment.attachments as string[] });
      } catch { console.log("Failed to delete comment attachments from cloud"); }
    }

    return { message: "Comment deleted successfully" };
  }
}

export const commentService = new CommentService();