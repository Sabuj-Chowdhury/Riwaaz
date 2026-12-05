import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/AppError";
import { sendResponse } from "../../utils/sendResponse";
import tryCatch from "../../utils/tryCatch";
import * as reviewService from "./review.service";
import { adminReviewQuerySchema } from "./review.validation";
import type {
  CreateReviewInput,
  UpdateReviewInput,
} from "./review.validation";

const getParam = (req: Request, name: string): string => {
  const value = req.params[name];
  if (typeof value !== "string" || !value) {
    throw new AppError(httpStatus.BAD_REQUEST, `Missing ${name}`);
  }
  return value;
};

export const createReview = tryCatch(
  async (req: Request, res: Response) => {
    const review = await reviewService.createReview(
      req.body as CreateReviewInput,
    );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Review submitted",
      data: review,
    });
  },
);

export const getProductReviews = tryCatch(
  async (req: Request, res: Response) => {
    const summary = await reviewService.getProductReviews(
      getParam(req, "slug"),
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Reviews retrieved",
      data: summary,
    });
  },
);

export const getReviews = tryCatch(
  async (req: Request, res: Response) => {
    const query = adminReviewQuerySchema.parse(req.query);
    const result = await reviewService.getAdminReviews(query);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Reviews retrieved",
      meta: result.meta,
      data: result.data,
    });
  },
);

export const updateReview = tryCatch(
  async (req: Request, res: Response) => {
    const { isVisible } = req.body as UpdateReviewInput;
    const review = await reviewService.setReviewVisibility(
      getParam(req, "id"),
      isVisible,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Review updated",
      data: review,
    });
  },
);

export const deleteReview = tryCatch(
  async (req: Request, res: Response) => {
    const result = await reviewService.deleteReview(getParam(req, "id"));

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Review deleted",
      data: result,
    });
  },
);
