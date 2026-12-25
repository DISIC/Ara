import { IsString, IsIn, IsBoolean, IsEmail, IsOptional } from "class-validator";
import { AuditReference, AuditType } from "../generated/prisma/enums";

export class CreateDebugAuditDto {
  /**
   * @example "RGAA_4"
   */
  @IsString()
  @IsIn(Object.values(AuditReference))
  auditReference: AuditReference;

  /**
   * @example "FULL"
   */
  @IsString()
  @IsIn(Object.values(AuditType))
  auditType: AuditType;

  /**
   * @example "My procedure"
   */
  @IsString()
  procedureName: string;

  /**
   * @example "john@audit.com"
   */
  @IsEmail()
  auditorEmail: string;

  @IsBoolean()
  isComplete: boolean;

  @IsBoolean()
  isPristine: boolean;

  @IsBoolean()
  fillStatement: boolean;

  @IsOptional()
  publicationDate?: Date;
}
