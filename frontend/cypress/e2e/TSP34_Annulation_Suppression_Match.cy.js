import { bugConnu } from '../support/bugConnu'

// Cypress clique automatiquement sur OK dans les fenêtres de confirmation.
describe('TSP34 - Annulation_Suppression_Match (E2E-10)', () => {
  beforeEach(() => {
    cy.connecterAdmin()
    cy.visit('/matches')
  })

  it('annule puis supprime un match à venir', () => {
    cy.dc('status-filter').select('A_VENIR')
    cy.dc('match-row').should('have.length', 12)
    cy.contains('button', 'Annuler').click()
    cy.dc('match-notice').should('contain', 'Match annulé.')
    cy.dc('match-row').should('have.length', 11)
    cy.dc('m-delete').first().click()
    cy.dc('match-notice').should('contain', 'Match supprimé.')
    cy.dc('match-row').should('have.length', 10)
  })

  bugConnu('ANO-005', 'affiche le badge Annulé', /contain 'Annulé'/, () => {
    cy.dc('status-filter').select('ANNULE')
    cy.dc('match-row').should('have.length', 1)
    cy.dc('status-badge').should('contain', 'Annulé')
  })
})
