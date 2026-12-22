import express from "express";
import { authenticationController } from "./modules";
import { globalErrorHandling } from "./middleware";
import { PORT } from "./config";
import { connectDB } from "./DB/connection.db";
import { userController } from "./modules/user";

import { postController } from "./modules/post";
import { promisify } from "util";
import { pipeline } from "stream";

import { cloudService, notificationService } from "./common/service";
import { commentController } from "./modules/comment";
const s3Response = promisify(pipeline);
const app: express.Application = express();
app.use(express.json())

app.all("/", async(req: express.Request, res: express.Response, next: express.NextFunction): Promise<express.Response> => {
 return res.status(200).json({ message: "Done" });
});
app.post("/send-notification", async(req: express.Request, res: express.Response, next: express.NextFunction): Promise<express.Response> => {
  const token=req.body.token
  await notificationService.sendNotification({
    token,
    notification:{
      title:"one",
      body:"lotrm"
    }
  })
  console.log({token})
 return res.status(200).json({ message: "Done" });

});
app.use("/auth", authenticationController);
app.use("/user", userController);
app.use("/post", postController);
app.use("/comment", commentController);
app.use('/assets', express.static('assets'));
app.use(globalErrorHandling)
// app.get(
//   "/upload/presigned/*path", 
//   async (req: express.Request, res: express.Response, next: express.NextFunction) => {
//     try {
//       const pathArray = req.params.path as string[];
//       const key = pathArray.join('/');

//       const defaultFilename = pathArray[pathArray.length - 1];

//       const {
//         download = 'false',
//         filename = defaultFilename
//       } = req.query as { download?: 'true' | 'false', filename?: string };

//       const url = await cloudService.createPreSignedFetchAssetLink({
//         key,
//         download,
//         filename
//       });

//       return res.status(200).json({ message: "Done", url });
//     } catch (error) {
//       next(error);
//     }
//   }
// );
app.get("/upload/*path", async(req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = (req.params.path as string[]).join('/')
    const {download=false, filename=(req.params.path as string[]).pop()} = req.query as { download?: 'true'|'false', filename?: string }
    // const {Body} =await cloudService.getAsset({ key })
    res.set("cross-origin-resource-policy", "cross-origin")})
//     if(download==='true'){
//  res.setHeader('Content-Type', `attachment; filename="${filename }"`);
//     }

   
//      return  await s3Response(Body as NodeJS.ReadableStream, res)
//  });

const startServer = async () => {
    try {
        await connectDB()
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`)
        })
    } catch (error) {
        console.error("Failed to start server:", error)
        process.exit(1)
    }
}

startServer()