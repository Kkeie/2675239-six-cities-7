import { Expose, Transform } from 'class-transformer';
import { IsEmail, IsIn, IsString, Length, MinLength } from 'class-validator';
import type { UserType } from '../types/offer.js';

export class RegisterUserDto {
  @Expose()
  @IsString()
  @Length(1, 15)
  public name!: string;

  @Expose()
  @IsEmail()
  public email!: string;

  @Expose()
  @IsString()
  @MinLength(6)
  public password!: string;

  @Expose()
  @IsIn(['regular', 'pro'])
  public type!: UserType;
}

export class LoginUserDto {
  @Expose()
  @IsEmail()
  public email!: string;

  @Expose()
  @IsString()
  @MinLength(6)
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
