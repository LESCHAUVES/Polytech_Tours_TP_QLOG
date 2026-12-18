describe('TSP25 - Acces_Visiteur (E2E-01)', () => {
  it("affiche l'accueil avec le bouton Se connecter", () => {
    cy.visit('/')
    cy.dc('nav-login').should('be.visible').and('contain', 'Se connecter')
  })

  for (const page of ['/planning', '/matches', '/results', '/profile', '/admin']) {
    it(`renvoie un visiteur de ${page} vers /login`, () => {
      cy.visit(page)
      cy.location('pathname').should('eq', '/login')
    })
  }
})
