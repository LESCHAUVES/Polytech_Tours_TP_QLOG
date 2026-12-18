import { ajouterEquipe, ajouterJoueur, ouvrirOnglet } from '../support/actions'

const EQUIPES = {
  Alpha: ['Ana Roy', 'Bob Roy'],
  Beta: ['Cara Lim', 'Dan Lim'],
  Gamma: ['Eva Ruiz', 'Fred Ruiz'],
  Delta: ['Gil Noel', 'Hugo Noel'],
  Epsilon: ['Ida Moss', 'Jim Moss'],
  Zeta: ['Kim Vidal', 'Leo Vidal'],
}

describe('TSP36 - Equipes_Poules_Ecran (E2E-12)', () => {
  it('crée 12 joueurs, 6 équipes et une poule', () => {
    cy.connecterAdmin()
    ouvrirOnglet('players')
    let licence = 300001
    for (const [entreprise, joueurs] of Object.entries(EQUIPES)) {
      for (const joueur of joueurs) {
        const [prenom, nom] = joueur.split(' ')
        const email = `${prenom}.${nom}@${entreprise}.fr`.toLowerCase()
        ajouterJoueur(prenom, nom, entreprise, `L${licence++}`, email)
        cy.dc('players-table').should('contain', joueur)
      }
    }

    cy.dc('tab-teams').click()
    for (const [entreprise, joueurs] of Object.entries(EQUIPES)) {
      ajouterEquipe(entreprise, ...joueurs)
      cy.dc('teams-table').should('contain', entreprise)
    }

    cy.dc('tab-pools').click()
    cy.dc('pool-name').type('Poule C')
    cy.dc('pool-teams')
      .find('option')
      .then((options) => {
        const choix = [...options].filter((o) => o.text.trim().split(' ')[0] in EQUIPES)
        cy.dc('pool-teams').select(choix.map((o) => o.value))
      })
    cy.dc('pool-submit').click()
    cy.contains('p', 'Poule C').should('contain', '(6 équipes)')
  })
})
