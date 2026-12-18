import { bugConnu } from '../support/bugConnu'

describe('TSP26 - Connexion (E2E-02)', () => {
  const echouer = () => cy.saisirIdentifiants(Cypress.env('playerEmail'), 'Mauvais@2025!')

  it("affiche l'accueil personnalisé après une connexion valide", () => {
    cy.connecterJoueur()
    cy.dc('welcome').should('contain', 'Bienvenue Jean')
  })

  bugConnu('ANO-012', 'affiche 4 tentatives restantes après un échec', /restantes : 4/, () => {
    cy.visit('/login')
    echouer()
    cy.dc('login-error').should('be.visible')
    cy.dc('attempts').should('contain', 'Tentatives restantes : 4')
  })

  bugConnu('ANO-013', 'bloque le compte au 5e échec', /Compte bloqué/, () => {
    cy.visit('/login')
    for (let i = 0; i < 5; i++) echouer()
    cy.dc('login-error').should('contain', 'Compte bloqué')
  })
})
