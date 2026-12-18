import { ouvrir, pourChaquePage, verifierAxe } from '../support/accessibilite'

const SANS_LIBELLE = /(label|select-name) : /
const bugs = {
  '/login': ['ANO-002', SANS_LIBELLE],
  '/matches#new': ['ANO-002', SANS_LIBELLE],
  '/profile': ['ANO-002', SANS_LIBELLE],
  '/change-password': ['ANO-002', SANS_LIBELLE],
  '/admin#teams': ['ANO-003', SANS_LIBELLE],
  '/admin#pools': ['ANO-003', SANS_LIBELLE],
  '/admin#accounts': ['ANO-003', SANS_LIBELLE],
  '/planning': ['ANO-021', /button-name : /],
}

describe('TSP41 - Accessibilite_ScanAutomatique (ACC-01)', () => {
  pourChaquePage('aucune violation WCAG 2.1 AA', bugs, (cible) => {
    // Date fixe : un mois qui commence un lundi n'a pas de case vide dans le calendrier.
    cy.clock(new Date(2027, 0, 15), ['Date'])
    ouvrir(cible, { avecDonnees: cible !== '/planning' })
    // Le contraste est vérifié par TSP42.
    verifierAxe({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      rules: { 'color-contrast': { enabled: false } },
    })
  })
})
