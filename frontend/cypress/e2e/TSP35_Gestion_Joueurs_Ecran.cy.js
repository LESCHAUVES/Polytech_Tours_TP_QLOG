import { ajouterJoueur, LUCIE, ouvrirOnglet } from '../support/actions'

describe('TSP35 - Gestion_Joueurs_Ecran (E2E-11)', () => {
  it('ajoute un joueur, refuse une licence invalide, supprime le joueur', () => {
    cy.connecterAdmin()
    ouvrirOnglet('players')
    ajouterJoueur(...LUCIE)
    cy.dc('players-table').should('contain', 'Lucie Martin')
    ajouterJoueur('Tom', 'Bernard', 'Tech Corp', 'L12', 'tom.bernard@techcorp.fr')
    cy.dc('admin-error').should('contain', 'format LXXXXXX')
    cy.dc('players-table').contains('tr', 'Lucie Martin').contains('button', 'Supprimer').click()
    cy.dc('players-table').should('not.contain', 'Lucie Martin')
  })
})
