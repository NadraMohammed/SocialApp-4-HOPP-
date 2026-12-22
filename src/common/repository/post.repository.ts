import { PostModel } from "../../DB/models/post.model";
import { IPost } from "../interface";
import { DatabaseRepository } from "./base.repository";
class PostRepository extends DatabaseRepository<IPost> {
  constructor() {
    super(PostModel);
  }
}
export const postRepository = new PostRepository();