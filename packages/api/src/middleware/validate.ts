import { Request, Response, NextFunction } from "express";
import { AnyZodObject, ZodError } from "zod";

export function validate(schema: AnyZodObject) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      req.body = await schema.parseAsync(req.body);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(422).json({
          error: "Validation failed",
          issues: err.errors.map((e) => ({ field: e.path.join("."), message: e.message })),
        });
        return;
      }
      next(err);
    }
  };
}
