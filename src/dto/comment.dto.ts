import { Expose, Transform, Type } from 'class-transformer';
import { IsInt, IsString, Length, Max, Min } from 'class-validator';
import { UserRdo } from './user.dto.js';

export class CreateCommentDto {
  @Expose()
  @IsString()
  @Length(50, 300)
  public comment!: string;

  @Expose()
  @IsInt()
  @Min(1)
  @Max(5)
  public rating!: number;
}

export class CommentRdo {
  @Expose()
  @Transform(({ obj }) => obj.id ?? obj._id?.toString(), { toClassOnly: true })
  public id!: string;

  @Expose()
  public publicationDate!: Date;

  @Expose()
  public comment!: string;

  @Expose()
  public rating!: number;

  @Expose()
  @Type(() => UserRdo)
  public author!: UserRdo;
}
