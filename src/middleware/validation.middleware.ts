import { NextFunction, Request, Response } from "express";
import { LanguageEnum } from "../common/enum";
import { ZodTypeAny } from "zod"; 
import { BadException } from "../common/exception";


type ValidationInputType = (lang: LanguageEnum) => ZodTypeAny;

export const validation = (schema: ValidationInputType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const lang = Number(req.headers["lang"]) || LanguageEnum.EN;

    const validationResult = schema(lang).safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
      file: req.file,
      files: req.files,
    });

    if (!validationResult.success) {
      
      return next(
        new BadException("Validation Error", validationResult.error.issues)
      );
    }

    
    req.validate = validationResult.data;
    next();
  };
};