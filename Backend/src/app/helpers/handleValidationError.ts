import type mongoose from "mongoose";
import type { IErrorSources, IGenericErrorResponse } from "../interface/error.types";

export const handleValidationError = (
  err: mongoose.Error.ValidationError,
): IGenericErrorResponse => {
  const errorSource: IErrorSources[] = Object.values(err.errors).map((error) => ({
    path: error.path,
    message: error.message,
  }));

  return {
    statusCode: 400,
    message: "Validation error",
    errorSource,
  };
};
