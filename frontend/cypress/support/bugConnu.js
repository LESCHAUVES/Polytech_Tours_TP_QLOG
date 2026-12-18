/**
 * Test qui prouve une anomalie de l'application : il est attendu en échec, et la CI reste verte.
 *
 * `erreur` est le message d'échec attendu : toute autre erreur fait échouer le test. Le jour où
 * l'anomalie est corrigée le test échoue aussi : remplacer alors `bugConnu(...)` par `it(...)`.
 */
export function bugConnu(ano, titre, erreur, test) {
  it(`[BUG CONNU ${ano}] ${titre}`, () => {
    cy.on('fail', (e) => {
      if (!erreur.test(e.message)) throw e
    })
    test()
    cy.then(() => {
      throw new Error('Anomalie corrigée ? Le test passe : remplacer bugConnu(...) par it(...)')
    })
  })
}
