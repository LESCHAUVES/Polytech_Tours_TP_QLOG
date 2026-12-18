import { bugConnu } from '../support/bugConnu'

describe('TSP31 - Liste_Matchs (E2E-07)', () => {
  beforeEach(() => {
    cy.connecterJoueur()
    cy.visit('/matches')
  })

  bugConnu('ANO-017', 'affiche seulement les matchs du joueur par défaut', /autres équipes/, () => {
    cy.dc('match-row').should('have.length.above', 0).then((lignes) => {
      const autres = [...lignes].filter((l) => !l.innerText.includes('Tech Corp'))
      expect(autres.length, 'matchs des autres équipes').to.equal(0)
    })
  })

  it('affiche tous les matchs puis filtre par statut', () => {
    cy.dc('show-all').check()
    cy.dc('match-row').should('have.length', 25)
    cy.dc('status-filter').select('TERMINE')
    cy.dc('match-row').should('have.length', 12)
    cy.dc('status-badge').each((badge) => expect(badge.text()).to.equal('Terminé'))
  })
})
