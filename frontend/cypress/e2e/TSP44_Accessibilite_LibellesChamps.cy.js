import { ouvrir, pourChaquePage } from '../support/accessibilite'

const bugs = {}
for (const page of ['/login', '/matches#new', '/profile', '/change-password']) {
  bugs[page] = ['ANO-002', /champs sans libellé/]
}
for (const page of ['/admin#players', '/admin#teams', '/admin#pools', '/admin#accounts']) {
  bugs[page] = ['ANO-003', /champs sans libellé/]
}

describe('TSP44 - Accessibilite_LibellesChamps (ACC-12)', () => {
  pourChaquePage('chaque champ a un libellé relié', bugs, (cible) => {
    ouvrir(cible)
    cy.get('main').then((main) => {
      // Un placeholder disparaît à la saisie : il ne compte pas comme libellé.
      const sans = [...main[0].querySelectorAll('input, select, textarea')]
        .filter((c) => c.checkVisibility() && !c.labels.length)
        .filter((c) => !c.ariaLabel && !c.getAttribute('aria-labelledby'))
        .map((c) => c.dataset.cy || c.outerHTML)
      expect(sans.join(', '), 'champs sans libellé').to.equal('')
    })
  })
})
