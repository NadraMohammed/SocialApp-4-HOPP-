import { z } from "zod";
import { LanguageEnum, PrivacyEnum, ReactionEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils/validation";

export const react = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      postId: generalValidationFields.id(lang),
    }),
    body: z.strictObject({
      reaction: z.nativeEnum(ReactionEnum).default(ReactionEnum.LIKE)
    }),
  });
}

export const list = (lang: LanguageEnum) => {
  return z.object({
    query: z.strictObject({
      search: z.string().optional(), 
      page: z.coerce.number().min(1).default(1), 
      limit: z.coerce.number().min(1).max(100).default(10),     
    })
  })
}

export const createPost = (lang: LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
      allowShare: z.coerce.boolean().default(true),
      content: z.string().min(5).max(50000).optional(),
      privacy: z.coerce.number().pipe(z.nativeEnum(PrivacyEnum)).default(PrivacyEnum.PUBLIC)
    }),
    files: z.array(generalValidationFields.file(lang)).max(3).optional()
  }).superRefine((data, ctx) => {
    if (!data.body?.content?.length && !data.files?.length) {
      ctx.addIssue({
        code: "custom",
        path: ['body', 'content'],
        message: "content or files is required"
      })
    }
    if (data.body.mentions?.length) {
      data.body.mentions = [...new Set(data.body.mentions)]
    }
  })
}

export const updatePost = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      postId: generalValidationFields.id(lang)
    }),
    body: z.strictObject({
      removeAttachment: z.array(z.string()).min(1).max(5).optional(),
      mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
      removementions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
      allowShare: z.coerce.boolean().optional(),
      content: z.string().min(5).max(50000).optional(),
      privacy: z.coerce.number().pipe(z.nativeEnum(PrivacyEnum)).optional()
    }),
    files: z.array(generalValidationFields.file(lang)).max(3).optional()
  }).superRefine((data, ctx) => {
    if (data.body.mentions?.length) {
      data.body.mentions = [...new Set(data.body.mentions)]
    }
    if (data.body.removeAttachment?.length) {
      data.body.removeAttachment = [...new Set(data.body.removeAttachment)]
    }
    if (data.body.removementions?.length) {
      data.body.removementions = [...new Set(data.body.removementions)]
    }
  })
}

export const postIdParam = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      postId: generalValidationFields.id(lang)
    })
  })
}