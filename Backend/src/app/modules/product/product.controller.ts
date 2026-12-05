import type { Request, Response } from "express";
import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/AppError";
import { sendResponse } from "../../utils/sendResponse";
import tryCatch from "../../utils/tryCatch";
import * as productService from "./product.service";
import {
  adminProductQuerySchema,
  productQuerySchema,
} from "./product.validation";
import type {
  CreateProductInput,
  UpdateProductInput,
} from "./product.validation";

const getFiles = (req: Request): Express.Multer.File[] =>
  Array.isArray(req.files) ? req.files : [];

const getParam = (req: Request, name: string): string => {
  const value = req.params[name];
  if (typeof value !== "string" || !value) {
    throw new AppError(httpStatus.BAD_REQUEST, `Missing ${name}`);
  }
  return value;
};

export const getProducts = tryCatch(
  async (req: Request, res: Response) => {
    const query = productQuerySchema.parse(req.query);
    const result = await productService.getPublicProducts(query);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Products retrieved",
      meta: result.meta,
      data: result.data,
    });
  },
);

export const getAdminProducts = tryCatch(
  async (req: Request, res: Response) => {
    const query = adminProductQuerySchema.parse(req.query);
    const result = await productService.getAdminProducts(query);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Products retrieved",
      meta: result.meta,
      data: result.data,
    });
  },
);

export const getAdminProductBySlug = tryCatch(
  async (req: Request, res: Response) => {
    const product = await productService.getAdminProductBySlug(
      getParam(req, "slug"),
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Product retrieved",
      data: product,
    });
  },
);

export const getProductBySlug = tryCatch(
  async (req: Request, res: Response) => {
    const product = await productService.getProductBySlug(
      getParam(req, "slug"),
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Product retrieved",
      data: product,
    });
  },
);

export const createProduct = tryCatch(
  async (req: Request, res: Response) => {
    const product = await productService.createProduct(
      req.body as CreateProductInput,
      getFiles(req),
    );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Product created",
      data: product,
    });
  },
);

export const updateProduct = tryCatch(
  async (req: Request, res: Response) => {
    const product = await productService.updateProduct(
      getParam(req, "id"),
      req.body as UpdateProductInput,
      getFiles(req),
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Product updated",
      data: product,
    });
  },
);

export const deleteProduct = tryCatch(
  async (req: Request, res: Response) => {
    const result = await productService.deleteProduct(getParam(req, "id"));

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Product deleted",
      data: result,
    });
  },
);
