import { Router, Request } from "express";
import { validation } from "../../middleware/validation.middleware";
import { ResponseFormatter } from "../../middleware/response.middleware";
import { postService } from "./post.service";
import * as validators from "./post.validation";
import { authentication } from "../authentication/auth.middleware";

import { IPost, IResponse, IUser } from "../../common/interface";
import { IFile } from "../../common/types";
import { updatePostDto } from "./dto/post.dto";
import { localFileUpload } from "../../common/utils/multer";

const router = Router();

router.post(
  "/",
  authentication(),
  localFileUpload({}).array("attachments", 3),
  validation(validators.createPost),
  ResponseFormatter(async (req: Request): Promise<IResponse<IPost>> => {
    const user = req.auth?.user as IUser;
    const post = await postService.createPost(
      req.validate.body,
      user._id!.toString(),
      (req.files as IFile[]) || []
    );
    return { data: post, status: 201 };
  })
);

router.patch(
  "/:postId",
  authentication(),
  localFileUpload({}).array("attachments", 3),
  validation(validators.updatePost),
  ResponseFormatter(async (req: Request): Promise<IResponse<IPost>> => {
    const user = req.auth?.user as IUser;
    const post = await postService.updatePost(
      req.validate.params as updatePostDto['params'],
      req.validate.body,
      user,
      (req.files as IFile[]) || []
    );
    return { data: post, status: 200 };
  })
);

router.get(
  "/",
  authentication(),
  ResponseFormatter(async (req: Request) => {
    const user = req.auth?.user as IUser;
    return { data: await postService.getAllMyPosts(user._id!.toString()), status: 200 };
  })
);

router.get(
  "/:postId",
  authentication(),
  validation(validators.postIdParam),
  ResponseFormatter(async (req: Request) => {
    return { data: await postService.getSinglePost(req.validate.params.postId), status: 200 };
  })
);

router.delete(
  "/:postId",
  authentication(),
  validation(validators.postIdParam),
  ResponseFormatter(async (req: Request) => {
    const user = req.auth?.user as IUser;
    return {
      data: await postService.deletePost(user._id!.toString(), req.validate.params.postId),
      status: 200
    };
  })
);

router.post(
  "/:postId/react",
  authentication(),
  validation(validators.react), 
  ResponseFormatter(async (req: Request): Promise<IResponse<IPost>> => {
    const user = req.auth?.user as IUser;
    const post = await postService.react(
      req.validate.params as { postId: string }, 
      req.validate.body as { reaction: number }, 
      user
    );
    return { data: post, status: 200 };
  })
);

export default router;