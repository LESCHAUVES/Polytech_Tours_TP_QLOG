import { bugConnu } from '../support/bugConnu'

describe('TSP28 - Deconnexion_SessionInvalide (E2E-04)', () => {
  const ouvrirMatchsAvecJeton = (jeton) => {
    cy.window().then((win) => win.localStorage.setItem('token', jeton))
    cy.intercept('GET', '**/api/v1/matches*').as('matchs')
    cy.visit('/matches')
    cy.wait('@matchs')
    cy.location('pathname').should('eq', '/login')
  }

  beforeEach(() => {
    // La page ne gère pas l'erreur 401 d'un jeton refusé : elle est attendue dans ce test.
    cy.on('uncaught:exception', (e) => !e.message.includes('status code 401'))
    cy.connecterJoueur()
  })

  it('interdit les pages protégées après la déconnexion', () => {
    cy.dc('logout').click()
    cy.location('pathname').should('eq', '/login')
    cy.visit('/matches')
    cy.location('pathname').should('eq', '/login')
  })

  it('renvoie un jeton invalide vers /login', () => {
    ouvrirMatchsAvecJeton('abc.def.ghi')
  })

  bugConnu('ANO-014', 'renvoie un jeton expiré vers /login', /'\/matches' to equal '\/login'/, () => {
    cy.window().then((win) => {
      const contenu = win.localStorage.getItem('token').split('.')[1]
      const session = JSON.parse(Cypress.Buffer.from(contenu, 'base64').toString())
      cy.task('signerJeton', { ...session, exp: 1700000000 }).then(ouvrirMatchsAvecJeton)
    })
  })
})
