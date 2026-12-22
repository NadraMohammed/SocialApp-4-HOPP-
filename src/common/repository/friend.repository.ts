import { FriendModel } from "../../DB/models";
import { IFriendReq } from "../interface";
import { DatabaseRepository } from "./base.repository";

class FriendRepository extends DatabaseRepository<IFriendReq> {
  constructor() {
    super(FriendModel);
  }
}

export const friendRepository = new FriendRepository();