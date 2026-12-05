import type { z } from "zod";
import type { IErrorSources, IGenericErrorResponse } from "../interface/error.types";

export const handleZodError = (err: z.ZodError): IGenericErrorResponse => {
  const errorSource: IErrorSources[] = err.issues.map((issue) => ({
    path: issue.path.map(String).join("."),
    message: issue.message,
  }));

  return {
    statusCode: 400,
    message: "Validation error",
    errorSource,
  };
};
