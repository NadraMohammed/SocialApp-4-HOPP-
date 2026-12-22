import { Router, Request } from "express";
import { commentService } from "./comment.service";
import { authentication } from "../authentication/auth.middleware";
import { validation } from "../../middleware/validation.middleware";
import { ResponseFormatter } from "../../middleware/response.middleware";

import * as validators from "./comment.validation";
import { IComment, IResponse, IUser } from "../../common/interface";
import { IFile } from "../../common/types";
import { localFileUpload } from "../../common/utils/multer";

const router = Router();

router.post(
  "/",
  authentication(),
  localFileUpload({ maxFileSize: 5 }).array("files", 3),
  validation(validators.createComment),
  ResponseFormatter(async (req: Request): Promise<IResponse<IComment>> => {
    const user = req.auth?.user as IUser;
    const comment = await commentService.create(user, req.validate.body, (req.files as IFile[]) || []);
    return { data: comment, status: 201 };
  })
);

router.post(
  "/reply",
  authentication(),
  localFileUpload({ maxFileSize: 5 }).array("files", 3),
  validation(validators.replyComment),
  ResponseFormatter(async (req: Request): Promise<IResponse<IComment>> => {
    const user = req.auth?.user as IUser;
    const reply = await commentService.reply(user, req.validate.body, (req.files as IFile[]) || []);
    return { data: reply, status: 201 };
  })
);

router.get(
  "/post/:postId",
  authentication(),
  validation(validators.postIdParam),
  ResponseFormatter(async (req: Request) => {
    const user = req.auth?.user as IUser;
    const comments = await commentService.getPostComments(req.validate.params.postId, user);
    return { data: comments, status: 200 };
  })
);

router.get(
  "/:commentId",
  authentication(),
  validation(validators.commentIdParam),
  ResponseFormatter(async (req: Request) => {
    const comment = await commentService.getSingleComment(req.validate.params.commentId);
    return { data: comment, status: 200 };
  })
);

router.patch(
  "/:commentId",
  authentication(),
  localFileUpload({ maxFileSize: 5 }).array("files", 3),
  validation(validators.updateComment),
  ResponseFormatter(async (req: Request): Promise<IResponse<IComment>> => {
    const user = req.auth?.user as IUser;
    const updated = await commentService.updateComment(user, req.validate.params.commentId, req.validate.body, (req.files as IFile[]) || []);
    return { data: updated, status: 200 };
  })
);

router.delete(
  "/:commentId",
  authentication(),
  validation(validators.commentIdParam),
  ResponseFormatter(async (req: Request) => {
    const user = req.auth?.user as IUser;
    const result = await commentService.deleteComment(user, req.validate.params.commentId);
    return { data: result, status: 200 };
  })
);

export default router;