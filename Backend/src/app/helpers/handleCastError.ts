import type mongoose from "mongoose";
import type { IGenericErrorResponse } from "../interface/error.types";

export const handleCastError = (
  _err: mongoose.Error.CastError,
): IGenericErrorResponse => ({
  statusCode: 400,
  message: "Invalid id. Please provide a valid MongoDB ObjectId.",
});
