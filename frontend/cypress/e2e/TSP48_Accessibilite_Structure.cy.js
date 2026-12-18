import { ouvrir, pourChaquePage } from '../support/accessibilite'
import { bugConnu } from '../support/bugConnu'

describe('TSP48 - Accessibilite_Structure (ACC-16)', () => {
  const bugs = { '/': ['ANO-024', /sauts de niveau/] }
  pourChaquePage('langue, zones et titres', bugs, (cible) => {
    ouvrir(cible)
    cy.get('html').should('have.attr', 'lang', 'fr')
    cy.get('nav').should('have.length', 1)
    cy.get('main').should('have.length', 1)
    cy.get('h1, h2, h3, h4, h5, h6').then((titres) => {
      const niveaux = [...titres].filter((t) => t.checkVisibility()).map((t) => +t.tagName[1])
      expect(niveaux.filter((n) => n === 1).length, 'nombre de h1').to.equal(1)
      const sauts = niveaux.filter((n, i) => i > 0 && n - niveaux[i - 1] > 1)
      expect(sauts.length, 'sauts de niveau').to.equal(0)
    })
  })

  bugConnu('ANO-009', 'chaque page a son propre titre', /titres différents/, () => {
    const chemins = ['/', '/planning', '/matches', '/results', '/profile', '/admin']
    const titres = new Set()
    cy.connecterAdmin()
    for (const chemin of chemins) {
      cy.visit(chemin)
      cy.get('main h1').should('be.visible')
      cy.title().then((titre) => titres.add(titre))
    }
    cy.then(() => expect(titres.size, 'titres différents').to.equal(chemins.length))
  })

  bugConnu('ANO-025', "emojis décoratifs masqués aux lecteurs d'écran", /emojis lus/, () => {
    const contientEmoji = (e) =>
      [...e.childNodes].some((n) => n.nodeType === 3 && /\p{Extended_Pictographic}/u.test(n.data))
    ouvrir('/')
    cy.get('body *').then((elements) => {
      const lus = [...elements].filter((e) => !e.closest('[aria-hidden=true]') && contientEmoji(e))
      expect(lus.length, 'emojis lus').to.equal(0)
    })
  })
})
