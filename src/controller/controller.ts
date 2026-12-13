import type { RequestHandler, Response, Router } from 'express';
import express from 'express';
import { StatusCodes } from 'http-status-codes';
import { injectable } from 'inversify';
import type { ControllerInterface } from '../types/controller.interface.js';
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

  protected get(path: string, handler: RequestHandler): void {
    this.addRoute({ method: 'get', path, handler });
  }

  protected post(path: string, handler: RequestHandler): void {
    this.addRoute({ method: 'post', path, handler });
  }

  protected delete(path: string, handler: RequestHandler): void {
    this.addRoute({ method: 'delete', path, handler });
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
    switch (route.method) {
      case 'get':
        this.router.get(route.path, route.handler);
        break;
      case 'post':
        this.router.post(route.path, route.handler);
        break;
      case 'delete':
        this.router.delete(route.path, route.handler);
        break;
      default:
        break;
    }
  }

  protected abstract configureRouter(): void;
}
