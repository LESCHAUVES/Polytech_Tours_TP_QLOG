// Chargé automatiquement avant chaque fichier de test E2E.
import './commands'

// Chaque test repart de la base du seed : un compte bloqué ne gêne pas le test suivant.
beforeEach(() => cy.task('restaurerBase'))
after(() => cy.task('restaurerBase'))
