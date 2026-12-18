import { dansNJours } from '../support/actions'

describe('TSP30 - Planning (E2E-06)', () => {
  beforeEach(() => {
    cy.connecterJoueur()
    cy.visit('/planning')
  })

  it('change de mois', () => {
    const verifierMois = (decalage) => {
      const d = new Date()
      const mois = new Date(d.getFullYear(), d.getMonth() + decalage, 1)
      const libelle = mois.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
      cy.dc('month-label').should('have.text', libelle)
    }
    verifierMois(0)
    cy.contains('button', 'Mois précédent').click()
    verifierMois(-1)
    cy.contains('button', 'Mois suivant').click()
    cy.contains('button', 'Mois suivant').click()
    verifierMois(1)
    cy.contains('button', 'Mois précédent').click()
    verifierMois(0)
  })

  it("affiche l'heure, les pistes et les équipes du jour choisi", () => {
    cy.lireApi(`/events?month=${dansNJours(0).slice(0, 7)}`).then(({ events }) => {
      const evenement = events[0]
      cy.dc('event-dot').first().parent().click()
      cy.get('main').should('contain', `Événements du ${evenement.event_date}`)
      cy.get('main').should('contain', evenement.event_time)
      for (const m of evenement.matches) {
        cy.get('main').should('contain', `Piste ${m.court_number}`)
        cy.get('main').should('contain', `${m.team1.company} vs ${m.team2.company}`)
      }
    })
  })

  it('indique un jour sans événement', () => {
    cy.dc('event-dot').should('exist')
    cy.get('main button.aspect-square:enabled').not(':has([data-cy=event-dot])').first().click()
    cy.get('main').should('contain', 'Aucun événement ce jour.')
  })
})
