
import { v2 as cloudinary } from "cloudinary";
import {
  UploadApiResponse,
  UploadApiErrorResponse,
} from "cloudinary";

import {
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
  APPLICATION_NAME,
} from "../../config";

import { randomUUID } from "crypto";
import { IFile } from "../types";
import { BadException } from "../exception";

export class CloudService {
  constructor() {
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      secure: true,
    });
  }

  private generateKey({
    folder = "general",
    file,
  }: {
    folder?: string;
    file: IFile;
  }): string {
    return `${APPLICATION_NAME}/${folder}/${randomUUID()}_${file.originalname}`;
  }

  async createPreSignedUploadAsset({
    folder = "general",
    ContentType,
    Originalname,
    expiresIn = 300,
  }: {
    folder?: string;
    ContentType: string;
    Originalname: string;
    expiresIn?: number;
  }): Promise<{
    url: string;
    Key: string;
    ContentType: string;
    signature: string;
    timestamp: number;
    api_key: string;
  }> {

    const key = this.generateKey({
      folder,
      file: { originalname: Originalname } as IFile,
    });

    const timestamp = Math.floor(Date.now() / 1000);

    const params = {
      timestamp,
      public_id: key,
    };

    const signature = cloudinary.utils.api_sign_request(
      params,
      CLOUDINARY_API_SECRET
    );

    const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;

    return {
      Key: key,
      url,
      ContentType,
      signature,
      timestamp,
      api_key: CLOUDINARY_API_KEY,
    };
  }

  async uploadAsset({
    files,
    folder = "general",
  }: {
    files: IFile;
    folder?: string;
  }): Promise<string> {

    const key = this.generateKey({ folder, file: files });

    return new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        {
          public_id: key,
          resource_type: "auto",
        },
        (error, result) => {
          if (error || !result) {
            return reject(error);
          }

          resolve(result.public_id);
        }
      );

      upload.end(files.buffer);
    });
  }

  async uploadLargeAsset({
    files,
    folder = "general",
    partSize = 5 * 1024 * 1024,
  }: {
    files: IFile;
    folder?: string;
    partSize?: number;
  }): Promise<UploadApiResponse> {

    const key = this.generateKey({ folder, file: files });

    return new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_chunked_stream(
        {
          public_id: key,
          resource_type: "auto",
          chunk_size: partSize,
        },
        (error, result) => {
          if (error || !result) {
            return reject(error);
          }

          resolve(result);
        }
      );

      upload.end(files.buffer);
    });
  }

  async uploadAssets({
    files,
    folder = "general",
  }: {
    files: IFile[];
    folder?: string;
  }): Promise<string[]> {

    const results = await Promise.all(
      files.map((file) =>
        this.uploadAsset({ files: file, folder })
      )
    );

    return results;
  }

  async uploadLargeAssets({
    files,
    folder = "general",
    partSize = 5 * 1024 * 1024,
  }: {
    files: IFile[];
    folder?: string;
    partSize?: number;
  }): Promise<string[]> {

    const results = await Promise.all(
      files.map((file) =>
        this.uploadLargeAsset({
          files: file,
          folder,
          partSize,
        })
      )
    );

    return results.map((res) => res.public_id);
  }

  async createPreSignedFetchAssetLink({
    key,
    download = "false",
    filename,
  }: {
    key: string;
    expiresIn?: number;
    download?: "true" | "false";
    filename?: string;
  }): Promise<string> {

    return cloudinary.url(key, {
      secure: true,
      sign_url: true,
      resource_type: "auto",
      flags:
        download === "true"
          ? `attachment:${filename || "download"}`
          : undefined,
    });
  }

  async getAsset({
    key,
  }: {
    key: string;
  }) {

    return await cloudinary.api.resource(key, {
      resource_type: "image",
    });
  }

  async deleteAsset({
    key,
  }: {
    key: string;
  }) {

    return await cloudinary.uploader.destroy(key, {
      resource_type: "image",
      invalidate: true,
    });
  }

  async deleteAssets({
    keys,
  }: {
    keys: string[];
  }) {

    return await cloudinary.api.delete_resources(keys, {
      resource_type: "image",
      invalidate: true,
    });
  }

  async listFolderDirs({
    prefix,
  }: {
    prefix: string;
  }) {

    return await cloudinary.api.resources({
      type: "upload",
      prefix: `${APPLICATION_NAME}/${prefix}`,
      max_results: 500,
    });
  }

  async deleteFolderDirs({
    prefix,
  }: {
    prefix: string;
  }) {

    return await cloudinary.api.delete_resources_by_prefix(
      `${APPLICATION_NAME}/${prefix}`,
      {
        resource_type: "image",
        invalidate: true,
      }
    );
  }
}

export const cloudService = new CloudService();
