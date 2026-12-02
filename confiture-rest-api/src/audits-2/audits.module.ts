import { Module } from "@nestjs/common";
import { AuditsModule as AuditResourcesModule } from "./audits/audits.module";
import { ExampleImagesModule } from "./example-images/example-images.module";
import { ExportsModule } from "./exports/exports.module";
import { NotesModule } from "./notes/notes.module";
import { PagesModule } from "./pages/pages.module";
import { ResultsModule } from "./results/results.module";
import { StatementsModule } from "./statements/statements.module";

@Module({
  imports: [
    AuditResourcesModule,
    PagesModule,
    StatementsModule,
    ExportsModule,
    NotesModule,
    ResultsModule,
    ExampleImagesModule
  ],
  providers: [
    // {
    //   provide: APP_INTERCEPTOR,
    //   useClass: NotFoundErrorInterceptor
    // }
  ]
})
export class AuditsModule {}
