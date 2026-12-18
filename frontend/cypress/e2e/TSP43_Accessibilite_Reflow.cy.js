import { ouvrir, PAGES, pourChaquePage } from '../support/accessibilite'

// Le menu d'un utilisateur connecté déborde sur toutes les pages : seule /login est correcte.
const connectees = PAGES.filter((page) => page !== '/login')
const bugs = Object.fromEntries(
  connectees.map((page) => [page, ['ANO-019', /largeur de la page/]]),
)

describe('TSP43 - Accessibilite_Reflow (ACC-05)', () => {
  pourChaquePage('pas de défilement horizontal à 320 px', bugs, (cible) => {
    cy.viewport(320, 640)
    ouvrir(cible)
    cy.document().then((doc) => {
      expect(doc.documentElement.scrollWidth, 'largeur de la page').to.be.at.most(320)
    })
  })
})
