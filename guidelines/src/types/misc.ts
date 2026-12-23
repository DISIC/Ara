import type { CreateDebugAuditDtoAuditReference, CreateDebugAuditDtoAuditType } from "./confiture-api.d.ts";

/**
 * `${…}` (not `…`): TS enum in the generated API types are not erasable syntax,
 * hence the string literal keys.
 */
export type AuditReference = `${CreateDebugAuditDtoAuditReference}`;
export type AuditType = `${CreateDebugAuditDtoAuditType}`;

export type CriteriaLinks = Record<string, string[]>;
