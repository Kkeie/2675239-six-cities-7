import type { RequestHandler, Response, Router } from 'express';
import express from 'express';
import { StatusCodes } from 'http-status-codes';
import { injectable } from 'inversify';
import type { ControllerInterface } from '../types/controller.interface.js';
import type { MiddlewareInterface } from '../types/middleware.interface.js';
import type { RouteInterface } from '../types/route.interface.js';

@injectable()
export abstract class Controller implements ControllerInterface {
  protected readonly router: Router = express.Router();

  public initRoutes(): void {
    this.configureRouter();
  }

  public getRouter(): Router {
    return this.router;
  }

  protected getRoute(path: string, handler: RequestHandler, middlewares?: MiddlewareInterface[]): void {
    this.addRoute({ method: 'get', path, handler, middlewares });
  }

  protected postRoute(path: string, handler: RequestHandler, middlewares?: MiddlewareInterface[]): void {
    this.addRoute({ method: 'post', path, handler, middlewares });
  }

  protected deleteRoute(path: string, handler: RequestHandler, middlewares?: MiddlewareInterface[]): void {
    this.addRoute({ method: 'delete', path, handler, middlewares });
  }

  protected ok<T>(res: Response, data: T): Response<T> {
    return res.status(StatusCodes.OK).json(data);
  }

  protected created<T>(res: Response, data: T): Response<T> {
    return res.status(StatusCodes.CREATED).json(data);
  }

  protected noContent(res: Response): Response {
    return res.status(StatusCodes.NO_CONTENT).end();
  }

  private addRoute(route: RouteInterface): void {
    const handlers = [...(route.middlewares ?? []).map((middleware) => middleware.execute), route.handler];
    switch (route.method) {
      case 'get':
        this.router.get(route.path, ...handlers);
        break;
      case 'post':
        this.router.post(route.path, ...handlers);
        break;
      case 'delete':
        this.router.delete(route.path, ...handlers);
        break;
      default:
        break;
    }
  }

  protected abstract configureRouter(): void;
}
