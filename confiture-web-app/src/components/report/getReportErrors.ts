import { findTopic } from "guidelines";
import { groupBy, mapValues, sortBy } from "lodash-es";
import { ReportStoreState } from "../../store";
import {
  AuditReferenceString,
  AuditReport,
  CriteriumResultStatus,
  ReportCriteriumResult,
  ReportUserImpact
} from "../../types";

export type ReportError = {
  id: number;
  name?: string;
  order: number;
  url: string;
  topics: {
    topic: number;
    name?: string;
    errors: ReportCriteriumResult[];
  }[];
};

export function getReportErrors(
  report: ReportStoreState,
  quickWinFilter: boolean,
  userImpactFilters: Array<ReportUserImpact | null>
): ReportError[] {
  // TODO: select audit reference (report.data.auditReference)
  const reference = "RGAA_4";
  const resultsGroupedByPage = {
    // include pages with no errors
    ...report.data?.context.samples.reduce<Record<string, []>>((acc, val) => {
      acc[val.id] = [];
      return acc;
    }, {}),

    ...groupBy(
      report.data?.results
        .filter((r) => {
          return r.status === CriteriumResultStatus.NOT_COMPLIANT;
        })
        .map((r) => ({
          ...r,
          notCompliantItems: r.notCompliantItems
            .filter(
              (item) => (!item.userImpact && userImpactFilters.includes(null)) ||
              (item.userImpact && userImpactFilters.includes(item.userImpact))
            ).filter((r) => {
              return quickWinFilter ? r.quickWin : r;
            })

        }))
        .filter((r) => r.notCompliantItems.length > 0),
      "pageId"
    )
  } as Record<number, AuditReport["results"]>;

  return sortBy(
    Object.entries(resultsGroupedByPage).map(([pageId, results]) => {
      return {
        id: Number(pageId),
        order: getPage(report, pageId).order,
        name: getPage(report, pageId).name,
        url: getPage(report, pageId).url,
        topics: sortBy(
          Object.values(
            mapValues(groupBy(results, "topic"), (results, topicNumber) => {
              return {
                topic: Number(topicNumber),
                name: getTopicName(Number(topicNumber), reference),
                errors: sortBy(results, "criterium"),
                errorsCount: results.flatMap(x => x.notCompliantItems).length
              };
            })
          ),
          "topic"
        )
      };
    }),
    (el) => el.order
  );
}

function getPage(report: ReportStoreState, pageId: number | string) {
  return report.data!.context.samples.find((p) => p.id === Number(pageId))!;
}

function getTopicName(topicNumber: number, reference: AuditReferenceString) {
  return findTopic(topicNumber, reference)?.title;
}
