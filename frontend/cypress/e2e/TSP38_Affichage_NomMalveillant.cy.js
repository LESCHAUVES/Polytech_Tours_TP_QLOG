import { ajouterEquipe, ajouterJoueur, creerMatch, ouvrirOnglet } from '../support/actions'
import { bugConnu } from '../support/bugConnu'

describe('TSP38 - Affichage_NomMalveillant (E2E-14)', () => {
  bugConnu('ANO-015', "affiche le nom piégé sans l'exécuter", /alertes ouvertes/, () => {
    const piege = 'Acme<img src=x onerror=alert(1)>'
    const alertes = []
    cy.on('window:alert', (message) => alertes.push(message))
    cy.connecterAdmin()
    ouvrirOnglet('players')
    ajouterJoueur('Ana', 'Roy', piege, 'L300101', 'ana.roy@acme.fr')
    cy.dc('players-table').should('contain', 'Ana Roy')
    ajouterJoueur('Bob', 'Roy', piege, 'L300102', 'bob.roy@acme.fr')
    cy.dc('players-table').should('contain', 'Bob Roy')
    cy.dc('tab-teams').click()
    ajouterEquipe(piege, 'Ana Roy', 'Bob Roy')
    cy.dc('teams-table').should('contain', 'Ana Roy & Bob Roy')

    cy.visit('/matches')
    creerMatch('Acme', 'Tech Corp', 3)
    cy.dc('match-row').last().should('contain', 'Ana Roy & Bob Roy')
    cy.dc('match-row')
      .last()
      .should((ligne) => {
        expect(`${alertes.length} - ${ligne.text()}`, 'alertes ouvertes et nom affiché')
          .to.match(/^0 - /)
          .and.to.contain(piege)
      })
  })
})
