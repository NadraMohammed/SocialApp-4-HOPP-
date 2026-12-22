import z from "zod";
import { acceptFriendReq, sendFriendReq } from "../user.validation";

export type sendFriendReq = z.infer<ReturnType<typeof sendFriendReq>>['body']
export type acceptFriendReq = z.infer<ReturnType<typeof acceptFriendReq>>['params']