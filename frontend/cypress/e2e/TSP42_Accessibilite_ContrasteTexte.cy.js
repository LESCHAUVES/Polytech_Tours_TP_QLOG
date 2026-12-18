import { ouvrir, pourChaquePage, verifierAxe } from '../support/accessibilite'

const bugs = { '/matches#new': ['ANO-020', /color-contrast : /] }

describe('TSP42 - Accessibilite_ContrasteTexte (ACC-02)', () => {
  pourChaquePage("contraste d'au moins 4,5:1", bugs, (cible) => {
    ouvrir(cible)
    verifierAxe({ runOnly: { type: 'rule', values: ['color-contrast'] } })
  })
})
