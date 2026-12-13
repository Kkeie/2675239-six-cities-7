import type { RequestHandler } from 'express';

export type RouteMethod = 'get' | 'post' | 'delete';

export interface RouteInterface {
  method: RouteMethod;
  path: string;
  handler: RequestHandler;
}
