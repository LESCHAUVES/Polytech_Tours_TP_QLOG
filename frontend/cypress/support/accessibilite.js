// Outils des tests d'accessibilité TSP41 à TSP50.
import { bugConnu } from './bugConnu'

// « /admin#teams » = onglet Équipes ; « /matches#new » = formulaire Nouveau match ouvert
export const PAGES = [
  '/', '/login', '/planning', '/matches#new', '/results', '/profile', '/change-password',
  '/admin#players', '/admin#teams', '/admin#pools', '/admin#accounts',
]

// Élément qui prouve que les données de la page sont affichées.
const PRETE = {
  '/': 'main h1',
  '/login': '[data-cy=email]',
  '/planning': '[data-cy=event-dot]',
  '/matches': '[data-cy=match-row]',
  '/results': '[data-cy=rankings-table] tbody tr',
  '/profile': '[data-cy=save]',
  '/change-password': '[data-cy=current]',
  '/admin': '[data-cy=players-table] tbody tr',
}

// Ouvre la page en administrateur (sauf /login) et attend ses données.
export function ouvrir(cible, { avecDonnees = true } = {}) {
  const [chemin, partie] = cible.split('#')
  if (chemin !== '/login') cy.connecterAdmin()
  cy.visit(chemin)
  cy.get(avecDonnees ? PRETE[chemin] : 'main h1').should('exist')
  if (chemin === '/admin') cy.dc(`tab-${partie}`).click()
  if (partie === 'new') {
    cy.dc('new-match').click()
    cy.dc('m-submit').should('be.visible')
  }
}

// Un test par page. `bugs` : page -> [anomalie, message d'échec attendu]
export function pourChaquePage(titre, bugs, test) {
  for (const cible of PAGES) {
    const nom = `${titre} : ${cible}`
    if (bugs[cible]) {
      const [ano, erreur] = bugs[cible]
      bugConnu(ano, nom, erreur, () => test(cible))
    } else {
      it(nom, () => test(cible))
    }
  }
}

export function chargerAxe() {
  cy.readFile('node_modules/axe-core/axe.min.js').then((source) =>
    cy.window().then((win) => {
      win.eval(source)
    }),
  )
}

export function verifierAxe(options) {
  chargerAxe()
  cy.window()
    .then({ timeout: 30000 }, (win) => win.axe.run(win.document, options))
    .then(({ violations }) => {
      const liste = violations.flatMap((v) => v.nodes.map((n) => `${v.id} : ${n.target}`))
      expect(liste.join('\n'), 'violations axe').to.equal('')
    })
}

// Nom lu par un lecteur d'écran (appeler chargerAxe avant).
export function nomAccessible(element) {
  const { axe } = element.ownerDocument.defaultView
  axe.setup(element.ownerDocument)
  const nom = axe.commons.text.accessibleText(element)
  axe.teardown()
  return nom
}
