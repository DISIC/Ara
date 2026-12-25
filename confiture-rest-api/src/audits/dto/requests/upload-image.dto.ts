import { Type } from "class-transformer";
import { IsInt, IsPositive } from "class-validator";

/*
The `@Type(() => Number)` decorator is required to correctly parse strings into numbers
*/

export class UploadImageDto {
  /**
   * @example 123
   */
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  pageId: number;

  /**
   * @example 3
   */
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  topic: number;

  /**
   * @example 2
   */
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  criterium: number;
}
