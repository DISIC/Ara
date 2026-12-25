/* eslint-disable style/quote-props -- keep criterion numbers quoted */
/* ("10.10" must not become 10.1) */

import type { AuditReference, CriteriaLinks } from "./types/index.ts";

export const linkedCriteriaRgaa4: CriteriaLinks = {
  "1.1": ["1.3"],
  "1.6": ["1.7"],
  "2.1": ["2.2"],
  "4.1": ["4.2"],
  "4.3": ["4.4"],
  "4.5": ["4.6"],
  "4.8": ["4.9"],
  "5.1": ["5.2"],
  "5.4": ["5.5"],
  "8.3": ["8.4"],
  "8.5": ["8.6"],
  "8.7": ["8.8"],
  "10.9": ["10.10"],
  "11.1": ["11.2"],
  "11.5": ["11.6", "11.7"],
  "12.3": ["12.4"],
  "13.3": ["13.4"],
  "13.5": ["13.6"]
};

export const linkedCriteriaRgaa5Web: Record<string, string[]> = {
  "1.1": ["1.3"],
  "1.6": ["1.7"],
  "2.1": ["2.2"],
  "4.1": ["4.2"],
  "4.3": ["4.4"],
  "4.5": ["4.6"],
  "4.8": ["4.9"],
  "5.1": ["5.2"],
  "5.4": ["5.5"],
  "8.3": ["8.4"],
  "8.5": ["8.6"],
  "8.7": ["8.8"],
  "10.9": ["10.10"],
  "11.1": ["11.2"],
  "11.5": ["11.6", "11.7"],
  "12.3": ["12.4"],
  "13.3": ["13.4"],
  "13.5": ["13.6"]
};

export const linkedCriteriaRgaa5Mobile: Record<string, string[]> = {
  "1.1": ["1.3"],
  "1.6": ["1.7"],
  "2.1": ["2.2"],
  "4.1": ["4.2"],
  "4.3": ["4.4"],
  "4.5": ["4.6"],
  "4.8": ["4.9"],
  "5.1": ["5.2"],
  "5.4": ["5.5"],
  "8.3": ["8.4"],
  "8.5": ["8.6"],
  "8.7": ["8.8"],
  "10.9": ["10.10"],
  "11.1": ["11.2"],
  "11.5": ["11.6", "11.7"],
  "12.3": ["12.4"],
  "13.3": ["13.4"],
  "13.5": ["13.6"]
};

export const linkedCriteriaRgaa5Document: Record<string, string[]> = {
  "1.1": ["1.3"],
  "1.6": ["1.7"],
  "2.1": ["2.2"],
  "4.1": ["4.2"],
  "4.3": ["4.4"],
  "4.5": ["4.6"],
  "4.8": ["4.9"],
  "5.1": ["5.2"],
  "5.4": ["5.5"],
  "8.3": ["8.4"],
  "8.5": ["8.6"],
  "8.7": ["8.8"],
  "10.9": ["10.10"],
  "11.1": ["11.2"],
  "11.5": ["11.6", "11.7"],
  "12.3": ["12.4"],
  "13.3": ["13.4"],
  "13.5": ["13.6"]
};

const LINKED_CRITERIA: Record<AuditReference, CriteriaLinks> = {
  RGAA_4: linkedCriteriaRgaa4,
  RGAA_5_Web: linkedCriteriaRgaa5Web,
  RGAA_5_Mobile: linkedCriteriaRgaa5Mobile,
  RGAA_5_Document: linkedCriteriaRgaa5Document
};

export function getLinkedCriteria(
  reference: AuditReference
): CriteriaLinks {
  return LINKED_CRITERIA[reference];
}
