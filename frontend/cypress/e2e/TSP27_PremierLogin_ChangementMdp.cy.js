import { creerCompteLucie, LUCIE } from '../support/actions'

describe('TSP27 - PremierLogin_ChangementMdp (E2E-03)', () => {
  it('impose de changer le mot de passe temporaire', () => {
    cy.connecterAdmin()
    creerCompteLucie()
    cy.dc('temp-password')
      .find('code')
      .invoke('text')
      .then((temporaire) => {
        cy.dc('logout').click()
        cy.location('pathname').should('eq', '/login')
        cy.saisirIdentifiants(LUCIE[4], temporaire)
        cy.location('pathname').should('eq', '/change-password')

        cy.remplir('current', temporaire)
        cy.remplir('new', 'abc')
        cy.remplir('confirm', 'abc')
        cy.dc('submit').click()
        cy.dc('error').should('contain', '12 caractères')

        cy.remplir('new', 'Nouveau@2026!x')
        cy.remplir('confirm', 'Nouveau@2026!y')
        cy.dc('submit').click()
        cy.dc('error').should('contain', 'ne correspondent pas')

        cy.remplir('confirm', 'Nouveau@2026!x')
        cy.dc('submit').click()
        cy.location('pathname').should('eq', '/profile')
      })
  })
})
