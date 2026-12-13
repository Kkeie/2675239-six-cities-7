import asyncHandler from 'express-async-handler';
import { plainToInstance } from 'class-transformer';
import type { Request } from 'express';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { TYPES } from '../const/tokens.js';
import { LoginUserDto, RegisterUserDto, UserRdo } from '../dto/user.dto.js';
import { HttpError } from '../exception/http-error.js';
import type { UserDocument } from '../models/user.model.js';
import { SessionService } from '../service/session.service.js';
import { UserService } from '../service/user.service.js';
import { Controller } from './controller.js';

const SESSION_COOKIE_NAME = 'session';
const SESSION_COOKIE_OPTIONS = { httpOnly: true, sameSite: 'lax' as const, path: '/' };

@injectable()
export class UsersController extends Controller {
  constructor(
    @inject(TYPES.UserService) private readonly userService: UserService,
    @inject(TYPES.SessionService) private readonly sessionService: SessionService,
  ) {
    super();
  }

  protected configureRouter(): void {
    this.post('/users/register', asyncHandler(async (req, res) => {
      const dto = plainToInstance(RegisterUserDto, req.body, { excludeExtraneousValues: true });
      let user: UserDocument;
      try {
        user = await this.userService.create(dto);
      } catch (error) {
        if (this.isDuplicateEmailError(error)) {
          throw new HttpError(StatusCodes.CONFLICT, 'Email is already registered');
        }
        throw error;
      }
      this.created(res, this.toUserRdo(user));
    }));

    this.get('/users/login', asyncHandler(async (req, res) => {
      const userId = this.requireUserId(req);
      const user = await this.userService.findById(userId);
      if (!user) {
        this.sessionService.destroy(req);
        throw new HttpError(StatusCodes.UNAUTHORIZED, 'Authentication is required');
      }
      this.ok(res, this.toUserRdo(user));
    }));

    this.post('/users/login', asyncHandler(async (req, res) => {
      const dto = plainToInstance(LoginUserDto, req.body, { excludeExtraneousValues: true });
      const user = await this.userService.verifyPassword(dto.email, dto.password);
      if (!user) {
        throw new HttpError(StatusCodes.UNAUTHORIZED, 'Invalid email or password');
      }
      const token = this.sessionService.create(user.id);
      res.cookie(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
      this.ok(res, this.toUserRdo(user));
    }));

    this.delete('/users/login', asyncHandler(async (req, res) => {
      this.requireUserId(req);
      this.sessionService.destroy(req);
      res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
      this.noContent(res);
    }));
  }

  private requireUserId(req: Request): string {
    const userId = this.sessionService.getUserId(req);
    if (!userId) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Authentication is required');
    }
    return userId;
  }

  private toUserRdo(user: UserDocument): UserRdo {
    return plainToInstance(UserRdo, user.toObject(), { excludeExtraneousValues: true });
  }

  private isDuplicateEmailError(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
  }
}
