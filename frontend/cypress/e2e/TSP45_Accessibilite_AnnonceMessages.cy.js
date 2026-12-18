import { ouvrir } from '../support/accessibilite'
import { ajouterJoueur } from '../support/actions'
import { bugConnu } from '../support/bugConnu'

const CAS = [
  {
    page: '/login',
    message: 'login-error',
    champ: 'password',
    provoquer() {
      ouvrir('/login')
      cy.saisirIdentifiants(Cypress.env('playerEmail'), 'Mauvais@2025!')
    },
  },
  {
    page: '/admin',
    message: 'admin-error',
    champ: 'p-license',
    provoquer() {
      ouvrir('/admin#players')
      ajouterJoueur('Tom', 'Bernard', 'Tech Corp', 'L12', 'tom.bernard@techcorp.fr')
    },
  },
  {
    page: '/profile',
    message: 'error',
    champ: 'birth-date',
    provoquer() {
      ouvrir('/profile')
      cy.dc('birth-date').type('2015-01-01')
      cy.dc('save').click()
    },
  },
  {
    page: '/change-password',
    message: 'error',
    champ: 'new',
    provoquer() {
      ouvrir('/change-password')
      cy.remplir('current', Cypress.env('adminPassword'))
      cy.remplir('new', 'abc')
      cy.remplir('confirm', 'abc')
      cy.dc('submit').click()
    },
  },
]

describe('TSP45 - Accessibilite_AnnonceMessages (ACC-13)', () => {
  for (const { page, message, champ, provoquer } of CAS) {
    bugConnu('ANO-010', `erreur annoncée et reliée au champ : ${page}`, /message annoncé/, () => {
      provoquer()
      // then et pas should : le message disparaît au bout de 5 s, il ne faut pas réessayer.
      cy.dc(message).should('be.visible').then((m) => {
        const annonce = m[0].closest('[role=alert], [aria-live]')
        expect(Boolean(annonce), 'message annoncé').to.equal(true)
      })
      cy.dc(champ).should('have.attr', 'aria-invalid', 'true')
      cy.dc(champ).should('have.attr', 'aria-describedby')
    })
  }
})
