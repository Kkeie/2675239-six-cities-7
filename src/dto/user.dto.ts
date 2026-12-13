import { Expose, Transform } from 'class-transformer';
import type { UserType } from '../types/offer.js';

export class RegisterUserDto {
  @Expose()
  public name!: string;

  @Expose()
  public email!: string;

  @Expose()
  public password!: string;

  @Expose()
  public type!: UserType;
}

export class LoginUserDto {
  @Expose()
  public email!: string;

  @Expose()
  public password!: string;
}

export class UserRdo {
  @Expose()
  @Transform(({ obj }) => obj.id ?? obj._id?.toString(), { toClassOnly: true })
  public id!: string;

  @Expose()
  public name!: string;

  @Expose()
  public email!: string;

  @Expose()
  public avatarUrl!: string;

  @Expose()
  public type!: UserType;
}
