import { z } from "zod";
import { createPost, react, updatePost, list } from "../post.validation";

export type createPostDto = z.infer<ReturnType<typeof createPost>>
export type updatePostDto = z.infer<ReturnType<typeof updatePost>>
export type ListDto = z.infer<ReturnType<typeof list>>
export type ReactDto = z.infer<ReturnType<typeof react>>