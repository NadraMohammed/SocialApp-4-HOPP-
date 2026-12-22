import { postRepository, userRepository } from "../../common/repository/index";
import { NotfoundException, ForbiddenException, BadException } from "../../common/exception/index";
import mongoose, { QueryFilter } from "mongoose";
import { createOtp } from "../../common/utils";
import { updatePostDto, createPostDto, ListDto, ReactDto } from "./dto/post.dto";
import { Ipaginate, IPost, IUser } from "../../common/interface";
import { IFile } from "../../common/types";
import { cloudService } from "../../common/service";
import { PrivacyEnum } from "../../common/enum";

export class PostService {
  private postRepository = postRepository;
  private userRepository = userRepository;
  private cloudService = cloudService;

getPrivacy(user: IUser): QueryFilter<IPost> {
  return {
    $or: [
      { privacy: PrivacyEnum.PUBLIC },
      { privacy: PrivacyEnum.ONLY_MY, createBy: user._id! }, 
      { privacy: PrivacyEnum.FRIENDS, createBy: { $in: [user._id!, ...(user.friends || [])] } }, 
    ]
  };
}

  async getPost(postId: string, user: IUser) {
    const post = await this.postRepository.findOne({ 
        filter: { _id: new mongoose.Types.ObjectId(postId), ...this.getPrivacy(user) } 
    });
    if (!post) throw new NotfoundException("Invalid post or you don't have access");
    return post;
  }

  async createPost(body: createPostDto['body'], userId: string, files: IFile[] = []): Promise<IPost> {
    const folderId = createOtp().toString();
    
    let attachments: string[] = [];
    if (files.length) {
      attachments = await this.cloudService.uploadAssets({ files, folder: `Post/${folderId}` });
    }

    return await this.postRepository.createOne({
      data: {
        ...body,
        attachments,
        folderId,
        createBy: new mongoose.Types.ObjectId(userId)
      }
    });
  }

  async updatePost(
    { postId }: updatePostDto['params'], 
    body: updatePostDto['body'], 
    user: IUser, 
    files: IFile[] = []
  ): Promise<IPost> {
    const { removeAttachment = [], removementions = [], mentions = [], allowShare, privacy, content } = body;

    if (mentions.length) {
      const existingUsers = await this.userRepository.find({ filter: { _id: { $in: mentions } } });
      if (existingUsers.length !== mentions.length) {
        throw new NotfoundException('Some mentioned accounts do not exist');
      }
    }


    const post = await this.postRepository.findOne({
      filter: { _id: new mongoose.Types.ObjectId(postId), createBy: user._id } as QueryFilter<IPost>
    });

    if (!post) throw new NotfoundException("Invalid postId or you are not the owner");

    let newAttachments: string[] = [];
    if (files.length) {
      newAttachments = await this.cloudService.uploadAssets({ files, folder: `Post/${post.folderId}` });
    }

    const currentAttachments = (post.attachments || []).filter((att) => !removeAttachment.includes(att));
    const finalAttachments = [...currentAttachments, ...newAttachments];

    if (finalAttachments.length > 3) throw new BadException("Post cannot hold more than 3 files");
    
    const finalContent = content ?? post.content;
    if (!finalContent?.length && finalAttachments.length === 0) {
      throw new BadException("Post cannot be empty");
    }

    const updatedPost = await this.postRepository.findByIdAndUpdate({
      id: new mongoose.Types.ObjectId(postId),
      update: {
        $set: {
          ...(content !== undefined && { content }),
          ...(allowShare !== undefined && { allowShare }),
          ...(privacy !== undefined && { privacy }),
          ...(mentions.length > 0 && { mentions }),
          attachments: finalAttachments
        },
        ...(removementions.length > 0 && { $pull: { mentions: { $in: removementions } } })
      } as QueryFilter<IPost>,
      options: { new: true }
    });

    if (!updatedPost) throw new NotfoundException("Failed to update post");

    if (removeAttachment.length) {
      await this.cloudService.deleteAssets({ keys: removeAttachment });
    }

    return updatedPost.toObject() as IPost;
  }

  async react({ postId }: ReactDto['params'], { reaction }: ReactDto['body'], user: IUser): Promise<IPost> {
    const post = await this.postRepository.findOneAndUpdate({
      filter: { ...this.getPrivacy(user), _id: new mongoose.Types.ObjectId(postId) },
      update: [
        {
          $set: {
            reactions: {
              $let: {
                vars: {
                  userReaction: {
                    $filter: { input: "$reactions", as: "r", cond: { $eq: ["$$r.createdBy", user._id] } }
                  }
                },
                in: {
                  $cond: [
                    { $eq: [{ $first: "$$userReaction.reaction" }, reaction] },
                    { $filter: { input: "$reactions", as: "r", cond: { $ne: ["$$r.createdBy", user._id] } } },
                    {
                      $cond: [
                        { $in: [user._id, "$reactions.createdBy"] },
                        {
                          $map: {
                            input: "$reactions",
                            as: "r",
                            in: {
                              $cond: [
                                { $eq: ["$$r.createdBy", user._id] },
                                { $mergeObjects: ["$$r", { reaction: reaction, updatedAt: "$$NOW" }] },
                                "$$r"
                              ]
                            }
                          }
                        },
                        {
                          $concatArrays: [
                            "$reactions",
                            [{ createdBy: user._id, reaction: reaction, createdAt: "$$NOW", updatedAt: "$$NOW" }]
                          ]
                        }
                      ]
                    }
                  ]
                }
              }
            }
          }
        }
      ]
    });

    if (!post) throw new BadException("Invalid postId");
    return post.toObject() as IPost;
  }

  async getAllMyPosts(userId: string) {
    return await this.postRepository.find({
      filter: { createBy: new mongoose.Types.ObjectId(userId) },
      options: { sort: { createdAt: -1 } } 
    });
  }

  async getSinglePost(postId: string) {
    const post = await this.postRepository.findById({
      id: new mongoose.Types.ObjectId(postId),
      options: { populate: [{ path: "createBy", select: "firstname lastname image" }] }
    });
    if (!post) throw new NotfoundException("Post not found");
    return post;
  }

  async list(user: IUser, { limit, page, search }: ListDto['query']): Promise<Ipaginate<IPost>> {
    return await this.postRepository.paginate({
      filter: { ...this.getPrivacy(user) },
      options: { populate: [{ path: "comments" }] },
      page,
      limit
    });
  }

  async deletePost(userId: string, postId: string) {
    const post = await this.postRepository.findById({ id: new mongoose.Types.ObjectId(postId) });
    if (!post) throw new NotfoundException("Post not found");

    if (post.createBy.toString() !== userId) {
      throw new ForbiddenException("You are not the owner of this post");
    }

    await this.postRepository.findByIdAndDelete({ id: new mongoose.Types.ObjectId(postId) });
    return { message: "Post deleted successfully" };
  }
}

export const postService = new PostService();