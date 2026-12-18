import { ouvrir, pourChaquePage } from '../support/accessibilite'
import { bugConnu } from '../support/bugConnu'

describe('TSP49 - Accessibilite_NavigationClavier (ACC-18)', () => {
  bugConnu('ANO-026', 'le premier Tab atteint « Aller au contenu »', /Aller au contenu/, () => {
    ouvrir('/login')
    // Départ de la touche Tab au début du document
    cy.document().then((doc) => {
      doc.defaultView.focus()
      doc.body.tabIndex = -1
      doc.body.focus()
      doc.body.removeAttribute('tabindex')
    })
    cy.tab()
    cy.focused().should('contain', 'Aller au contenu')
  })

  it('permet de se connecter sans la souris', () => {
    ouvrir('/login')
    cy.dc('email').type(Cypress.env('adminEmail'))
    cy.tab()
    cy.focused().should('have.attr', 'data-cy', 'password').type(Cypress.env('adminPassword'))
    cy.tab()
    cy.focused().should('have.attr', 'data-cy', 'submit').type('{enter}')
    cy.dc('welcome').should('be.visible')
  })

  pourChaquePage("Tab atteint tout, dans l'ordre", {}, (cible) => {
    ouvrir(cible)
    cy.document().then((doc) => {
      const cibles = [...doc.querySelectorAll('a[href], button, input, select, textarea')].filter(
        (e) => e.checkVisibility() && !e.disabled,
      )
      const atteints = new Set()
      doc.addEventListener('focusin', (e) => atteints.add(cibles.indexOf(e.target)))
      cibles[0].focus()
      // Un champ date ou heure prend plusieurs Tab (jour, mois, année).
      for (let i = 0; i < cibles.length + 10; i++) cy.tab()
      cy.then(() => {
        expect([...atteints]).to.deep.equal(cibles.map((_, i) => i))
      })
    })
  })
})
