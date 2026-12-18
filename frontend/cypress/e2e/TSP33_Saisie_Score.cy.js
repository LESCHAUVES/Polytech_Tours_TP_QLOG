import { verifierClassement } from '../support/actions'

describe('TSP33 - Saisie_Score (E2E-09)', () => {
  beforeEach(() => {
    cy.connecterAdmin()
    cy.visit('/matches')
    cy.dc('status-filter').select('A_VENIR')
    cy.dc('match-row').should('have.length', 12)
  })

  const saisir = (score1, score2) => {
    cy.window().then((win) => {
      cy.stub(win, 'prompt').onFirstCall().returns(score1).onSecondCall().returns(score2)
    })
    cy.dc('m-score').first().click()
  }

  it('enregistre un score valide et met à jour le classement', () => {
    cy.lireApi('/results/rankings').then((avant) => {
      saisir('6-4, 6-3', '4-6, 3-6')
      cy.dc('match-notice').should('contain', 'Score enregistré.')
      cy.dc('status-filter').select('TERMINE')
      cy.dc('match-row').should('have.length', 13)
      cy.dc('status-badge').each((badge) => expect(badge.text()).to.equal('Terminé'))
      cy.lireApi('/results/rankings').should('not.deep.equal', avant)
    })
    verifierClassement()
  })

  it('refuse un score mal écrit', () => {
    saisir('6/4', '6/4')
    cy.dc('match-error').should('contain', 'Format de score invalide')
    cy.dc('match-row').should('have.length', 12)
  })
})
