import { dansNJours } from '../support/actions'

describe('TSP40 - Profil_Ecran (E2E-16)', () => {
  beforeEach(() => {
    cy.connecterJoueur()
    cy.visit('/profile')
    cy.dc('first-name').should('have.value', 'Jean')
  })

  it('modifie le prénom', () => {
    cy.remplir('first-name', 'Jeannot')
    cy.dc('save').click()
    cy.dc('success').should('contain', 'Profil mis à jour.')
  })

  it('refuse un joueur de moins de 16 ans', () => {
    cy.dc('birth-date').type(dansNJours(-11 * 365))
    cy.dc('save').click()
    cy.dc('error').should('contain', '16 ans')
  })

  it('affiche la licence en lecture seule', () => {
    cy.get('main input:disabled').invoke('val').should('match', /^L\d{6}$/)
  })
})
