import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/AppError";
import { sendResponse } from "../../utils/sendResponse";
import tryCatch from "../../utils/tryCatch";
import * as collectionService from "./collection.service";
import type {
  CreateCollectionInput,
  UpdateCollectionInput,
} from "./collection.validation";

const getParam = (req: Request, name: string): string => {
  const value = req.params[name];
  if (typeof value !== "string" || !value) {
    throw new AppError(httpStatus.BAD_REQUEST, `Missing ${name}`);
  }
  return value;
};

export const getCollections = tryCatch(
  async (_req: Request, res: Response) => {
    const collections = await collectionService.getPublicCollections();

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Collections retrieved",
      data: collections,
    });
  },
);

export const getAdminCollections = tryCatch(
  async (_req: Request, res: Response) => {
    const collections = await collectionService.getAdminCollections();

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Collections retrieved",
      data: collections,
    });
  },
);

export const getCollectionBySlug = tryCatch(
  async (req: Request, res: Response) => {
    const collection = await collectionService.getCollectionBySlug(
      getParam(req, "slug"),
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Collection retrieved",
      data: collection,
    });
  },
);

export const createCollection = tryCatch(
  async (req: Request, res: Response) => {
    const collection = await collectionService.createCollection(
      req.body as CreateCollectionInput,
      req.file,
    );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Collection created",
      data: collection,
    });
  },
);

export const updateCollection = tryCatch(
  async (req: Request, res: Response) => {
    const collection = await collectionService.updateCollection(
      getParam(req, "id"),
      req.body as UpdateCollectionInput,
      req.file,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Collection updated",
      data: collection,
    });
  },
);

export const deleteCollection = tryCatch(
  async (req: Request, res: Response) => {
    const result = await collectionService.deleteCollection(
      getParam(req, "id"),
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Collection deleted",
      data: result,
    });
  },
);
