import type { Request } from 'express';
import { randomBytes } from 'node:crypto';
import { injectable } from 'inversify';

const SESSION_COOKIE_NAME = 'session';

@injectable()
export class SessionService {
  private readonly sessions = new Map<string, string>();

  public create(userId: string): string {
    const token = randomBytes(32).toString('hex');
    this.sessions.set(token, userId);
    return token;
  }

  public getUserId(request: Request): string | undefined {
    const token = this.getToken(request);
    return token ? this.sessions.get(token) : undefined;
  }

  public destroy(request: Request): void {
    const token = this.getToken(request);
    if (token) {
      this.sessions.delete(token);
    }
  }

  private getToken(request: Request): string | undefined {
    const authorization = request.headers.authorization;
    if (authorization) {
      return /^Bearer (\S+)$/i.exec(authorization)?.[1];
    }
    const cookies = request.headers.cookie?.split(';') ?? [];
    const sessionCookie = cookies.find((cookie) => cookie.trim().startsWith(`${SESSION_COOKIE_NAME}=`));
    if (!sessionCookie) {
      return undefined;
    }
    const value = sessionCookie.trim().slice(SESSION_COOKIE_NAME.length + 1);
    try {
      return decodeURIComponent(value);
    } catch {
      return undefined;
    }
  }
}
