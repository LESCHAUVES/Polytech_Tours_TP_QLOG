import { creerMatch } from '../support/actions'
import { bugConnu } from '../support/bugConnu'

describe('TSP32 - Creation_Match (E2E-08)', () => {
  beforeEach(() => {
    cy.connecterAdmin()
    cy.visit('/matches')
    cy.dc('match-row').should('have.length', 25)
    creerMatch('Tech Corp', 'Innov Ltd', 1)
    cy.dc('match-row').should('have.length', 26)
  })

  it('crée un match à venir', () => {
    // Le plus lointain de la liste, triée par date
    cy.dc('match-row').last().should('contain', 'Tech Corp').and('contain', 'À venir')
  })

  bugConnu('ANO-018', 'refuse une piste déjà occupée', /match-error/, () => {
    creerMatch('Tech Corp', 'Innov Ltd', 1)
    cy.dc('match-error').should('be.visible')
    cy.dc('match-row').should('have.length', 26)
  })
})
