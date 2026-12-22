import { z } from "zod";
import { LanguageEnum } from "../../common/enum/index";
import { generalValidationFields } from "../../common/utils/validation";

export const createComment = (lang: LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      postId: generalValidationFields.id(lang),
      content: z.string().min(5).max(50000).optional(),
      mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
    }),
    files: z.array(generalValidationFields.file(lang)).max(3).optional()
  }).superRefine((data, ctx) => {
    if (!data?.body?.content && !data.files?.length) {
      ctx.addIssue({
        code: "custom",
        path: ['body', "content"],
        message: lang === LanguageEnum.AR ? "المحتوى مطلوب" : "Content is required"
      });
    }
    if (data.body?.mentions?.length) {
      data.body.mentions = [...new Set(data.body.mentions)]
    }
  });
}

export const replyComment = (lang: LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      postId: generalValidationFields.id(lang),
      commentId: generalValidationFields.id(lang),
      content: z.string().min(5).max(50000).optional(),
      mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
    }),
    files: z.array(generalValidationFields.file(lang)).max(3).optional()
  }).superRefine((data, ctx) => {
    if (!data?.body?.content && !data.files?.length) {
      ctx.addIssue({
        code: "custom",
        path: ['body', "content"],
        message: lang === LanguageEnum.AR ? "المحتوى مطلوب" : "Content is required"
      });
    }
    if (data.body?.mentions?.length) {
      data.body.mentions = [...new Set(data.body.mentions)]
    }
  });
}

export const updateComment = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      commentId: generalValidationFields.id(lang)
    }),
    body: z.strictObject({
      content: z.string().min(5).max(50000).optional(),
      mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
      removeMentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
      removeAttachments: z.array(z.string()).min(1).optional(),
   
    }),
    files: z.array(generalValidationFields.file(lang)).max(3).optional()
  }).superRefine((data, ctx) => {
    const hasBodyUpdates = 
      data.body?.content !== undefined || 
      data.body?.mentions?.length || 
      data.body?.removeMentions?.length || 
      data.body?.removeAttachments?.length;

    if (!hasBodyUpdates && !data.files?.length) {
      ctx.addIssue({
        code: "custom",
        message: "No update data provided",
        path: ["body"]
      });
    }

    if (data.body?.mentions?.length) {
      data.body.mentions = [...new Set(data.body.mentions)];
    }
    if (data.body?.removeMentions?.length) {
      data.body.removeMentions = [...new Set(data.body.removeMentions)];
    }
    if (data.body?.mentions && data.body?.removeMentions) {
      const intersection = data.body.mentions.filter(
        id => data.body.removeMentions?.includes(id)
      );
      if (intersection.length > 0) {
        ctx.addIssue({
          code: "custom",
          message: "Cannot add and remove the same mention in one request",
          path: ["body", "mentions"]
        });
      }
    }
  })
}

export const commentIdParam = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            commentId: generalValidationFields.id(lang)
        })
    })
}

export const postIdParam = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidationFields.id(lang)
        })
    })
}