import { Injectable } from "@nestjs/common";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { AuditType, CriterionResultStatus } from "../../generated/prisma/enums";
import { PrismaService } from "../../prisma.service";
import { EVENTS } from "../../utils";
import { CRITERIA, CRITERIA_BY_AUDIT_TYPE } from "./criteria";
import { ResultResponseDto } from "./dto/result-response.dto";
import { UpdateResultRequestDto } from "./dto/update-result-request.dto";
import { UpdateResultsRequestDto } from "./dto/update-results-request.dto";

@Injectable()
export class ResultsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2
  ) {}

  //
  // CRUD methods
  //

  async getResults(
    uniqueId: string,
    slug: string
  ): Promise<ResultResponseDto[]> {
    const audit = await this.prisma.audit.findUniqueOrThrow({
      where: {
        editUniqueId: uniqueId,
        isHidden: false
      },
      select: { auditType: true }
    });

    const results = await this.prisma.auditedPage
      .findUniqueOrThrow({
        where: {
          auditUniqueId_slug: {
            auditUniqueId: uniqueId,
            slug
          },
          audit: {
            isHidden: false
          }
        }
      })
      .results({ include: { exampleImages: true } });

    return ResultsService.getResultsWithPlaceholders(results, audit.auditType);
  }

  async updateResult(
    uniqueId: string,
    slug: string,
    topic: number,
    criterion: number,
    data: UpdateResultRequestDto
  ): Promise<ResultResponseDto> {
    const page = await this.prisma.auditedPage.findUniqueOrThrow({
      where: {
        auditUniqueId_slug: {
          auditUniqueId: uniqueId,
          slug
        },
        audit: {
          isHidden: false
        }
      }
    });

    const result = await this.prisma.criterionResult.upsert({
      where: {
        pageId_topic_criterium: {
          pageId: page.id,
          topic,
          criterium: criterion
        }
      },
      create: {
        criterium: criterion,
        topic,
        page: { connect: { id: page.id } },
        status: data.status,
        compliantComment: data.compliantComment,
        notApplicableComment: data.notApplicableComment
      },
      update: {
        status: data.status,
        compliantComment: data.compliantComment,
        notApplicableComment: data.notApplicableComment
      },
      include: {
        exampleImages: true
      }
    });

    this.eventEmitter.emit(EVENTS.RESULT_UPDATED, uniqueId);

    return result;
  }

  async updateResults(
    uniqueId: string,
    slug: string,
    data: UpdateResultsRequestDto[]
  ): Promise<void> {
    await this.prisma.auditedPage.update({
      where: {
        auditUniqueId_slug: {
          auditUniqueId: uniqueId,
          slug
        },
        audit: {
          isHidden: false
        }
      },
      data: {
        results: {
          updateMany: data.map((dto) => ({
            data: {
              status: dto.status,
              compliantComment: dto.compliantComment,
              notApplicableComment: dto.notApplicableComment
            },
            where: {
              topic: dto.topic,
              criterium: dto.criterion
            }
          })),
          createMany: {
            data: data.map((dto) => ({
              criterium: dto.criterion,
              topic: dto.topic,
              status: dto.status,
              compliantComment: dto.compliantComment,
              notApplicableComment: dto.notApplicableComment
            })),
            skipDuplicates: true
          }
        }
      }
    });

    this.eventEmitter.emit(EVENTS.RESULT_UPDATED, uniqueId);
  }

  //
  // Utility methods
  //

  /** Set status of results to NOT_APPLICABLE if in given topics */
  async prefillNotApplicableTopics(
    uniqueId: string,
    notApplicableTopics: number[]
  ): Promise<void> {
    const pages = await this.prisma.auditedPage.findMany({
      where: {
        OR: [
          { audit: { editUniqueId: uniqueId } },
          { auditTransverse: { editUniqueId: uniqueId } }
        ]
      },
      select: { id: true }
    });

    await this.prisma.criterionResult.createMany({
      data: pages.flatMap((page) =>
        CRITERIA.filter(({ topic }) => notApplicableTopics.includes(topic)).map(
          ({ criterium, topic }) => ({
            pageId: page.id,
            topic,
            criterium,
            status: CriterionResultStatus.NOT_APPLICABLE
          })
        )
      )
    });
  }

  /** Determine if an audit is complete by comparing results count with total count depending on audit type. */
  async isAuditComplete(uniqueId: string): Promise<boolean> {
    const audit = await this.prisma.audit.findUniqueOrThrow({
      where: { editUniqueId: uniqueId },
      include: {
        pages: true
      }
    });

    const testedCount = await this.prisma.criterionResult.count({
      where: {
        page: {
          auditUniqueId: uniqueId
        },
        status: {
          not: CriterionResultStatus.NOT_TESTED
        },
        OR: CRITERIA_BY_AUDIT_TYPE[audit.auditType]
      }
    });

    const expectedCount =
      CRITERIA_BY_AUDIT_TYPE[audit.auditType].length * audit.pages.length;

    return testedCount === expectedCount;
  }

  /**
   * Returns an array of results so that even if some are missing in the
   * database, we get all 106 criteria in the result array
   * (or 25, or 50, depending on the audit type).
   *
   * For example, if we have only 3 results in db :
   * ```
   * [r1, r2, r4] -> [r1, r2, r3 (filler), r4, r5 (filler), ..., r106 (filler)]
   * ```
   */
  static getResultsWithPlaceholders(
    existingResults: ResultResponseDto[],
    auditType: AuditType
  ): ResultResponseDto[] {
    return CRITERIA_BY_AUDIT_TYPE[auditType].map((criterion) => {
      const existingResult = existingResults.find(
        (result) =>
          result.topic === criterion.topic &&
          result.criterium == criterion.criterium
      );

      // return real result
      if (existingResult) {
        return existingResult;
      }

      // return placeholder result
      return {
        status: CriterionResultStatus.NOT_TESTED,
        compliantComment: null,
        notApplicableComment: null,
        exampleImages: [],

        notCompliantItems: [],

        topic: criterion.topic,
        criterium: criterion.criterium
      };
    });
  }
}
