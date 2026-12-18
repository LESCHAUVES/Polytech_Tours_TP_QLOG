import { chargerAxe, nomAccessible, ouvrir } from '../support/accessibilite'
import { bugConnu } from '../support/bugConnu'

describe('TSP46 - Accessibilite_Calendrier (ACC-14)', () => {
  bugConnu('ANO-011', 'annonce la date, les événements et la sélection', /nom du jour/, () => {
    ouvrir('/planning')
    chargerAxe()
    cy.dc('month-label')
      .invoke('text')
      .then((mois) => {
        const attendu = new RegExp(`\\d+ ${mois}, \\d+ événement`, 'i')
        cy.dc('event-dot').first().parent().then((jour) => {
          expect(nomAccessible(jour[0]), 'nom du jour').to.match(attendu)
        })
      })
    cy.dc('event-dot').first().parent().click()
    cy.dc('event-dot').first().parent().should((jour) => {
      const selection = jour.attr('aria-pressed') || jour.attr('aria-selected')
      expect(selection, 'jour sélectionné').to.equal('true')
    })
  })
})
