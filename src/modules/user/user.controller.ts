import { Router, Request, NextFunction, Response } from "express";
import { validation } from "../../middleware/validation.middleware";
import { ResponseFormatter } from "../../middleware/response.middleware";
import { UserService } from "./user.service";
import * as validators from "./user.validation";
import { authentication } from "../authentication/auth.middleware";
import { IUser } from "../../common/interface";
import { acceptFriendReq } from "./dto/user.dto";

const router = Router();
const userService = new UserService();

router.use(authentication());

router.get("/profile/:id", ResponseFormatter(async (req: Request) => {
    return { data: await userService.getProfile(req.params.id as string, req.auth?.user._id!.toString()) };
}));

router.get("/profile", ResponseFormatter(async (req: Request) => {
    return { data: await userService.getProfile(req.auth?.user._id!.toString(), req.auth?.user._id!.toString()) };
}));

router.patch("/profile", validation(validators.updateProfile), ResponseFormatter(async (req: Request) => {
    return { data: await userService.updateProfile(req.auth?.user._id!.toString(), req.body) };
}));

router.patch("/profile-image", 
  ResponseFormatter(async (req: Request) => {
    const result = await userService.profileImage(req.body, req.auth!.user as any);
    return { data: result };
  })
);

router.post("/:userId/follow", validation(validators.followUser), ResponseFormatter(async (req: Request) => {
    return { data: await userService.followUser(req.auth?.user._id!.toString(), req.params.userId as string) };
}));

router.delete("/:userId/unfollow", validation(validators.followUser), ResponseFormatter(async (req: Request) => {
    return { data: await userService.unfollowUser(req.auth?.user._id!.toString(), req.params.userId as string) };
}));

router.get("/search", validation(validators.searchUser), ResponseFormatter(async (req: Request) => {
    return { data: await userService.searchUsers(req.query.search as string) };
}));

router.post("/send-friend-request", 
  validation(validators.sendFriendReq),
  ResponseFormatter(async (req: Request) => {
  
    const result = await userService.sendFriendReq(req.body, req.auth?.user as any);
    return { data: result };
  })
);

router.patch("/accept-friend-request/:FriendReqId", 
  validation(validators.acceptFriendReq),
  ResponseFormatter(async (req: Request) => {
    const { FriendReqId } = req.params as { FriendReqId: string }; 
    const result = await userService.acceptFriendReq(FriendReqId, req.auth?.user as any);
    return { data: result };
  })
);

router.patch("/cancel-friend-request/:FriendReqId", 
  validation(validators.acceptFriendReq),
  ResponseFormatter(async (req: Request) => {
    const { FriendReqId } = req.params as { FriendReqId: string }; 
    const result = await userService.cancelFriendReq(FriendReqId, req.auth?.user as any);
    return { data: result };
  })
);

export default router;