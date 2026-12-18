describe('TSP29 - Cloisonnement_Roles (E2E-05)', () => {
  it("cache l'administration à un joueur", () => {
    cy.connecterJoueur()
    cy.dc('nav-admin').should('not.exist')
    cy.visit('/admin')
    cy.location('pathname').should('eq', '/')

    cy.visit('/matches')
    cy.dc('match-row').should('have.length.above', 0)
    cy.contains('button', /Nouveau match|Saisir le score|Annuler|Supprimer/).should('not.exist')
  })
})
