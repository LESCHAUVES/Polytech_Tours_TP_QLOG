import { creerCompteLucie } from '../support/actions'
import { bugConnu } from '../support/bugConnu'

describe('TSP37 - Creation_Compte_Ecran (E2E-13)', () => {
  beforeEach(() => {
    cy.connecterAdmin()
    creerCompteLucie()
  })

  it('affiche le mot de passe temporaire', () => {
    cy.dc('temp-password').find('code').invoke('text').should('have.length.at.least', 12)
  })

  bugConnu('ANO-016', "n'affiche plus le mot de passe au retour sur l'onglet", /not to exist/, () => {
    cy.dc('tab-players').click()
    cy.dc('tab-accounts').click()
    cy.dc('acc-player').should('be.visible')
    cy.dc('temp-password').should('not.exist')
  })
})
