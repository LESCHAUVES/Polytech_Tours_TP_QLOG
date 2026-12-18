// Commandes communes aux tests E2E (TSP25 à TSP50).

// Éléments repérés par data-cy : les libellés ne sont pas reliés aux champs (ANO-002).
Cypress.Commands.add('dc', (nom) => cy.get(`[data-cy="${nom}"]`))

// Vide un champ puis le remplit, sans interpréter les accolades des mots de passe.
Cypress.Commands.add('remplir', (nom, valeur) => {
  cy.dc(nom).clear()
  cy.dc(nom).type(valeur, { parseSpecialCharSequences: false })
})

// Remplit /login, valide et attend la réponse de l'API.
Cypress.Commands.add('saisirIdentifiants', (email, motDePasse) => {
  cy.intercept('POST', '**/auth/login').as('login')
  cy.remplir('email', email)
  cy.remplir('password', motDePasse)
  cy.dc('submit').click()
  cy.wait('@login')
})

function seConnecter(email, motDePasse) {
  cy.visit('/login')
  cy.saisirIdentifiants(email, motDePasse)
  cy.location('pathname').should('eq', '/')
  cy.dc('logout').should('be.visible')
}

Cypress.Commands.add('connecterJoueur', () =>
  seConnecter(Cypress.env('playerEmail'), Cypress.env('playerPassword')),
)
Cypress.Commands.add('connecterAdmin', () =>
  seConnecter(Cypress.env('adminEmail'), Cypress.env('adminPassword')),
)

// Lit l'API avec le jeton de la session en cours.
Cypress.Commands.add('lireApi', (chemin) =>
  cy.window().then((win) =>
    cy
      .request({
        url: `${Cypress.env('apiUrl')}${chemin}`,
        headers: { Authorization: `Bearer ${win.localStorage.getItem('token')}` },
      })
      .its('body'),
  ),
)

// Vraie touche du clavier : Cypress 13 ne sait pas simuler Tab.
Cypress.Commands.add('tab', () => {
  const touche = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }
  const envoyer = (type) =>
    Cypress.automation('remote:debugger:protocol', {
      command: 'Input.dispatchKeyEvent',
      params: { type, ...touche },
    })
  cy.then(() => envoyer('rawKeyDown').then(() => envoyer('keyUp')))
})
