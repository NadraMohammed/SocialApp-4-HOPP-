import { z } from "zod";
import { LanguageEnum } from "../../../common/enum";
import {
  createComment,
  replyComment,
  updateComment,
  commentIdParam,
  postIdParam,
} from "../comment.validation";

const createSchema = createComment(LanguageEnum.EN);
export type CreateCommentDto = {
  body: z.infer<typeof createSchema>["body"];
  files?: z.infer<typeof createSchema>["files"];
};


const replySchema = replyComment(LanguageEnum.EN);
export type ReplyCommentDto = {
  body: z.infer<typeof replySchema>["body"];
  files?: z.infer<typeof replySchema>["files"];
};


const updateSchema = updateComment(LanguageEnum.EN);
export type UpdateCommentDto = {
  body: z.infer<typeof updateSchema>["body"];
  params: z.infer<typeof updateSchema>["params"];
  files?: z.infer<typeof updateSchema>["files"];
};