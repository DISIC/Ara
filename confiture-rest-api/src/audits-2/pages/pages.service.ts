import { Injectable } from "@nestjs/common";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { PrismaService } from "../../prisma.service";
import { EVENTS, slugify } from "../../utils";
import { StatementsService } from "../statements/statements.service";
import { CreatePageRequestDto } from "./dto/create-page-request.dto";
import { PageResponseDto } from "./dto/page-response.dto";
import { UpdatePageRequestDto } from "./dto/update-pages-request.dto";

export const TRANSVERSE_ELEMENTS_SLUG: string = "elements-transverses";

@Injectable()
export class PagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
    private readonly statementsService: StatementsService
  ) {}

  async createPage(
    editUniqueId: string,
    data: CreatePageRequestDto
  ): Promise<PageResponseDto> {
    const existingSlugs = (
      await this.prisma.auditedPage.findMany({
        where: {
          auditUniqueId: editUniqueId,
          audit: {
            isHidden: false
          }
        },
        select: { slug: true }
      })
    ).map((el) => el.slug);
    const slug = PagesService.generateUniqueSlug(data.name, existingSlugs);

    const page = await this.prisma.auditedPage.create({
      data: {
        ...data,
        audit: {
          connect: { editUniqueId }
        },
        slug,
        order: existingSlugs.length + 1
      }
    });

    await this.statementsService.updateStatementDate(editUniqueId);

    return page;
  }

  async createPages(
    editUniqueId: string,
    data: CreatePageRequestDto[]
  ): Promise<PageResponseDto[]> {
    const existingSlugs = (
      await this.prisma.auditedPage.findMany({
        where: {
          auditUniqueId: editUniqueId,
          audit: {
            isHidden: false
          }
        },
        select: { slug: true }
      })
    ).map((el) => el.slug);

    const slugs = PagesService.generateManyUniqueSlugs(
      data.map((x) => x.name),
      existingSlugs
    );

    const pages = await this.prisma.auditedPage.createManyAndReturn({
      data: data.map((p, i) => ({
        ...p,
        slug: slugs[i],
        order: i,
        auditUniqueId: editUniqueId
      }))
    });

    await this.statementsService.updateStatementDate(editUniqueId);

    return pages;
  }

  async getPages(editUniqueId: string): Promise<PageResponseDto[]> {
    return await this.prisma.auditedPage.findMany({
      where: {
        auditUniqueId: editUniqueId,
        audit: {
          isHidden: false
        }
      }
    });
  }

  async getPage(editUniqueId: string, slug: string): Promise<PageResponseDto> {
    return await this.prisma.auditedPage.findUniqueOrThrow({
      where: {
        auditUniqueId_slug: {
          auditUniqueId: editUniqueId,
          audit: {
            isHidden: false
          },
          slug
        }
      }
    });
  }

  async updatePages(
    editUniqueId: string,
    data: UpdatePageRequestDto[]
  ): Promise<PageResponseDto[]> {
    return this.prisma.$transaction(async (tx) => {
      // delete pages that are not in data but in existing pages
      const updatedPageIds = data.filter((p) => p.id).map((p) => p.id!);
      await tx.auditedPage.deleteMany({
        where: {
          audit: { editUniqueId, isHidden: false },
          id: { notIn: updatedPageIds }
        }
      });

      const pageSlugs = PagesService.generateManyUniqueSlugs(
        data.map((p) => p.name),
        []
      );

      // add new pages and update existing ones
      const upserts = data.map(async (p, i) => {
        const slug = pageSlugs[i];
        if (p.id) {
          return tx.auditedPage.update({
            where: {
              id: p.id,
              audit: { editUniqueId, isHidden: false }
            },
            data: {
              name: p.name,
              url: p.url,
              slug,
              order: i
            }
          });
        } else {
          return tx.auditedPage.create({
            data: {
              name: p.name,
              url: p.url,
              slug,
              order: i,
              audit: {
                connect: {
                  editUniqueId,
                  isHidden: false
                }
              }
            }
          });
        }
      });

      // update audit statement and edition date
      // TODO: call service directly
      this.eventEmitter.emit(EVENTS.PAGES_UPDATED, editUniqueId);

      await this.statementsService.updateStatementDate(editUniqueId);

      // return updated pages
      return await Promise.all(upserts);
    });
  }

  static generateManyUniqueSlugs(
    pageNames: string[],
    existingSlugs: string[]
  ): string[] {
    const generatedSlugs: string[] = [];
    for (let i = 0; i < pageNames.length; i++) {
      const pageName = pageNames[i];
      const slug = this.generateUniqueSlug(pageName, [
        ...existingSlugs,
        ...generatedSlugs
      ]);
      generatedSlugs.push(slug);
    }
    return generatedSlugs;
  }

  static generateUniqueSlug(pageName: string, existingSlugs: string[]): string {
    let slug = slugify(pageName);
    const slugs = [...existingSlugs, TRANSVERSE_ELEMENTS_SLUG];
    for (let i = 1; slugs.includes(slug); i++) {
      slug = `${slugify(pageName)}-${i}`;
    }
    return slug;
  }
}
