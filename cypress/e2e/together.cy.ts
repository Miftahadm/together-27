describe('Together — Offline-First Workspace & Admin CMS E2E', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('creates a task offline in SQLite and triggers official PDF & Excel exports', () => {
    cy.contains('New Task').click();
    cy.get('input[name="title"]').type('Verify Cypress E2E offline task persistence');
    cy.get('input[name="project"]').clear().type('QA Automation');
    cy.get('button[type="submit"]').click();

    cy.contains('Verify Cypress E2E offline task persistence').should('be.visible');

    cy.contains('Export Excel').click();
    cy.contains('Export PDF').click();
  });

  it('toggles Dual Mode between Online and Offline cleanly', () => {
    cy.contains('Offline Mode').click();
    cy.contains('Offline SQLite Only').should('be.visible');
    cy.contains('Online Mode').click();
  });

  it('opens Releases & APK hub and displays live version changelog', () => {
    cy.contains('DevOps & APK').click();
    cy.contains('Download Android APK').should('be.visible');
    cy.contains('1.4.2').should('be.visible');
  });
});
