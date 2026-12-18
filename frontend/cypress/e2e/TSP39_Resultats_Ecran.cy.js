import { verifierClassement } from '../support/actions'

describe('TSP39 - Resultats_Ecran (E2E-15)', () => {
  beforeEach(() => cy.connecterJoueur())

  it("affiche les statistiques de l'API", () => {
    cy.lireApi('/results/my-results').then(({ statistics: s }) => {
      cy.visit('/results')
      const attendu = {
        'Matchs joués': s.total_matches,
        Victoires: s.wins,
        Défaites: s.losses,
        'Taux de victoire': `${s.win_rate}%`,
      }
      for (const [libelle, valeur] of Object.entries(attendu)) {
        cy.contains('.card p', libelle).prev().should('have.text', String(valeur))
      }
    })
  })

  it("affiche le classement de l'API", () => verifierClassement())
})
