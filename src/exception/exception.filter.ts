import type { ErrorRequestHandler, Express, RequestHandler } from 'express';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { TYPES } from '../const/tokens.js';
import { LoggerService } from '../service/logger.service.js';
import { HttpError } from './http-error.js';

@injectable()
export class ExceptionFilter {
  private readonly notFoundHandler: RequestHandler = (req, _res, next) => {
    next(new HttpError(StatusCodes.NOT_FOUND, `Route ${req.method} ${req.path} was not found`));
  };

  private readonly errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }

    const requestError = error instanceof Error ? error : new Error(String(error));
    const status = error instanceof HttpError
      ? error.statusCode
      : this.getStatusCode(error);
    const isHttpError = status >= 400 && status < 500;
    const statusCode = isHttpError ? status : StatusCodes.INTERNAL_SERVER_ERROR;

    this.logger.error('Request exception intercepted', {
      method: req.method,
      url: req.originalUrl,
      statusCode,
      error: requestError,
    });

    res.status(statusCode).json({
      error: isHttpError ? requestError.message : 'Internal server error',
    });
  };

  constructor(@inject(TYPES.Logger) private readonly logger: LoggerService) {}

  public register(app: Express): void {
    app.use(this.notFoundHandler);
    app.use(this.errorHandler);
  }

  private getStatusCode(error: unknown): number {
    if (typeof error !== 'object' || error === null) {
      return StatusCodes.INTERNAL_SERVER_ERROR;
    }
    const candidate = error as { status?: unknown; statusCode?: unknown };
    const status = candidate.status ?? candidate.statusCode;
    return typeof status === 'number' ? status : StatusCodes.INTERNAL_SERVER_ERROR;
  }
}
