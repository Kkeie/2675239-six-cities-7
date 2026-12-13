import type { Router } from 'express';

export interface ControllerInterface {
  initRoutes(): void;
  getRouter(): Router;
}
