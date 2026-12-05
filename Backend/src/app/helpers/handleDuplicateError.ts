import type { IGenericErrorResponse } from "../interface/error.types";

export const handleDuplicateError = (err: {
  message: string;
}): IGenericErrorResponse => {
  const matchedArray = err.message.match(/"([^"]*)"/);
  return {
    statusCode: 409,
    message: `${matchedArray?.[1] ?? "Value"} already exists`,
  };
};
