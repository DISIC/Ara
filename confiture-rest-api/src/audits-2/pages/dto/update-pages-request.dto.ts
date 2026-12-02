import { IsNumber, IsString } from "class-validator";
import { IsUndefinable } from "../../../utils";

export class UpdatePageRequestDto {
  @IsNumber()
  @IsUndefinable()
  id?: number;

  @IsString()
  name: string;

  @IsString()
  url: string;
}
