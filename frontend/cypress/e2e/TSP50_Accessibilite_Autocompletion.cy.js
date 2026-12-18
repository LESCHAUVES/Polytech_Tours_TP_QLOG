import { ouvrir } from '../support/accessibilite'
import { bugConnu } from '../support/bugConnu'

const ATTENDUS = {
  '/login': { email: /^(username|email)$/, password: /^current-password$/ },
  '/change-password': {
    current: /^current-password$/,
    new: /^new-password$/,
    confirm: /^new-password$/,
  },
  '/profile': {
    'first-name': /^given-name$/,
    'last-name': /^family-name$/,
    email: /^email$/,
    'birth-date': /^bday$/,
  },
}

describe('TSP50 - Accessibilite_Autocompletion (ACC-19)', () => {
  for (const [page, champs] of Object.entries(ATTENDUS)) {
    bugConnu('ANO-027', `remplissage automatique : ${page}`, /champs sans autocomplete/, () => {
      ouvrir(page)
      cy.get('main form').then((form) => {
        const sans = Object.keys(champs).filter((champ) => {
          const valeur = form.find(`[data-cy="${champ}"]`).attr('autocomplete') || ''
          return !champs[champ].test(valeur)
        })
        expect(sans.join(', '), 'champs sans autocomplete').to.equal('')
      })
    })
  }
})
