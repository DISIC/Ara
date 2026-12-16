import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  Min,
  registerDecorator,
  ValidateNested,
  ValidationArguments,
  ValidationOptions
} from "class-validator";
import { getAllCriteria } from "guidelines";
import {
  CriterionResultStatus,
  CriterionResultUserImpact
} from "../../../generated/prisma/client";

/** Validates the criterium property to make sure the criterium exists in the RGAA. */
export function IsRgaaCriterium(validationOptions?: ValidationOptions) {
  return function (
    object: Pick<UpdateResultsItem, "topic" | "criterium">,
    propertyName: string
  ) {
    registerDecorator({
      name: "isRgaaCriterium",
      target: object.constructor,
      propertyName: propertyName,
      constraints: [],
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          const { topic } = args.object as UpdateResultsItem;
          // TODO: select audit reference
          return !!getAllCriteria("RGAA_4").find(
            (criterium) =>
              criterium.criterium === value && criterium.topic === topic
          );
        }
      }
    });
  };
}

class UpdateResultsItem {
  // ID

  /**
   * @example 123
   */
  @IsNumber()
  pageId: number;

  /**
   * @example 3
   */
  @IsInt()
  @Min(1)
  @Max(13)
  topic: number;

  /**
   * @example 2
   */
  @IsInt()
  @IsPositive()
  @IsRgaaCriterium({
    message:
      "topic and criterium numbers must be a valid RGAA criterium combination"
  })
  criterium: number;

  // DATA

  /**
   * @example "NOT_COMPLIANT"
   */
  @IsString()
  @IsIn(Object.values(CriterionResultStatus))
  status: CriterionResultStatus;

  /**
   * @example "Ad culpa cupidatat proident amet ullamco proident proident mollit ipsum enim consectetur consequat labore."
   */
  @IsString()
  @IsOptional()
  compliantComment: string | null;

  /**
   * @example "Officia aliquip aute ipsum in eiusmod ea et."
   */
  @IsString()
  @IsOptional()
  notApplicableComment: string | null;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CriterionResultNotCompliantItem)
  notCompliantItems?: CriterionResultNotCompliantItem[];
}

class CriterionResultNotCompliantItem {
  // ID
  @IsNumber()
  @IsOptional()
  id?: number;

  @IsString()
  @IsOptional()
  title: string | null;

  @IsString()
  @IsOptional()
  comment: string | null;

  @IsIn(Object.values(CriterionResultUserImpact))
  @IsOptional()
  userImpact: CriterionResultUserImpact | null;

  @IsBoolean()
  quickWin: boolean;
}

export class UpdateResultsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateResultsItem)
  data: UpdateResultsItem[];
}
