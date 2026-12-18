import { chargerAxe, nomAccessible, ouvrir } from '../support/accessibilite'
import { bugConnu } from '../support/bugConnu'

describe('TSP47 - Accessibilite_BoutonsOngletsTableaux (ACC-15)', () => {
  beforeEach(() => ouvrir('/admin#players'))

  bugConnu('ANO-022', "le bouton Supprimer dit ce qu'il supprime", /nom du bouton/, () => {
    chargerAxe()
    cy.dc('players-table')
      .contains('tr', 'Jean Joueur')
      .find('button')
      .then((bouton) => {
        expect(nomAccessible(bouton[0]), 'nom du bouton').to.contain('Jean Joueur')
      })
  })

  bugConnu('ANO-023', 'les onglets sont balisés comme des onglets', /\[role=tab\]/, () => {
    cy.get('[role=tab]').should('have.length', 4)
    cy.get('[role=tab][aria-selected=true]').should('have.length', 1).and('contain', 'Joueurs')
  })

  it('les tableaux ont des en-têtes de colonne', () => {
    cy.dc('players-table').find('thead th').first().should('have.text', 'Nom')
  })
})
