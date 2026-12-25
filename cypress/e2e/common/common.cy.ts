describe("Common", () => {
  it("check that audit stats are coherent across pages", () => {
    cy.createTestAccount({ login: true }).then(({ username }) => {
      cy.createTestAudit({
        auditorEmail: username,
        isComplete: true,
        fillStatement: true,
        complianceRate: 51
      }).then(({ editId, reportId }) => {
        // TODO: include OnboardingModal donut when fixed
        cy.visit("http://localhost:3000/compte");
        cy.get(".audit-compliance-level").should("contain.text", "Taux de conformité\u00A0 51\u00A0%Partiellement conforme");

        cy.visit(`http://localhost:3000/declarations/${reportId}`);
        cy.contains(`51 % des critères`);

        cy.visit(`http://localhost:3000/rapport/${reportId}`);
        cy.get("[role='tabpanel'] .card-metric.card-metric--blue").should(
          "contain.text",
          "51\u00A0%"
        );
        cy.get("[role='tabpanel'] .card-metric.card-metric--red").should(
          "contain.text",
          "41"
        );
        cy.get("[role='tabpanel'] .card-metric.card-metric--green").should(
          "contain.text",
          "43"
        );

        cy.visit(`http://localhost:3000/audits/${editId}/generation`);
        cy.get(".card-metric.card-metric--blue").should("contain.text", "51\u00A0%");
        cy.get(".card-metric.card-metric--red").should("contain.text", "41");
        cy.get(".card-metric.card-metric--green").should("contain.text", "43");

        cy.contains("button", username).click();
        cy.contains("button", "Me déconnecter").click();

        cy.visit(`http://localhost:3000/audits/${editId}/synthese`);
        cy.get(".card-metric.card-metric--blue").should("contain.text", "51\u00A0%");
        cy.get(".card-metric.card-metric--red").should("contain.text", "41");
        cy.get(".card-metric.card-metric--green").should("contain.text", "43");
      });
    });
  });
});
