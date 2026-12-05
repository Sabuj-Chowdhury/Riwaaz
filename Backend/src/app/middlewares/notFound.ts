import type { Request, Response } from "express";
import httpStatus from "http-status-codes";

const notFound = (_req: Request, res: Response) => {
  res.status(httpStatus.NOT_FOUND).json({
    success: false,
    message: "Route not found",
    errorSource: [],
    err: null,
    stack: null,
  });
};

export default notFound;
