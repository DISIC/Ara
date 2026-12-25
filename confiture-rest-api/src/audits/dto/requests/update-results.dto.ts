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
  registerDecorator,
  ValidateNested,
  ValidationArguments,
  ValidationOptions
} from "class-validator";
import { getAllCriterionIds } from "guidelines";
import {
  CriterionResultStatus,
  CriterionResultUserImpact
} from "../../../generated/prisma/client";

/** Validates the criterium property to make sure the criterium exists in the RGAA. */
// TODO: improve this to validate all references (not only RGAA 4), and then use it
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
          return !!getAllCriterionIds("RGAA_4").find(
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
  @IsInt()
  @IsPositive()
  pageId: number;

  /**
   * @example 3
   */
  @IsInt()
  @IsPositive()
  topic: number;

  /**
   * @example 2
   */
  @IsInt()
  @IsPositive()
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
