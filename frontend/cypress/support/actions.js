// Gestes répétés dans plusieurs tests.

export const LUCIE = ['Lucie', 'Martin', 'Tech Corp', 'L200001', 'lucie.martin@techcorp.fr']

// Date locale au format AAAA-MM-JJ, n jours après aujourd'hui.
export function dansNJours(n) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  const deux = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
}

export function ouvrirOnglet(onglet) {
  cy.visit('/admin')
  cy.dc('players-table').should('contain', 'Jean Joueur')
  cy.dc(`tab-${onglet}`).click()
}

export function ajouterJoueur(...valeurs) {
  const champs = ['p-first', 'p-last', 'p-company', 'p-license', 'p-email']
  champs.forEach((champ, i) => cy.remplir(champ, valeurs[i]))
  cy.dc('p-submit').click()
}

export function choisir(champ, texte) {
  cy.dc(champ)
    .contains('option', texte)
    .then((option) => cy.dc(champ).select(option.val()))
}

export function ajouterEquipe(entreprise, joueur1, joueur2) {
  cy.remplir('t-company', entreprise)
  choisir('t-p1', joueur1)
  choisir('t-p2', joueur2)
  cy.dc('t-submit').click()
}

// Ajoute Lucie et crée son compte : le mot de passe temporaire est ensuite affiché.
export function creerCompteLucie() {
  ouvrirOnglet('players')
  ajouterJoueur(...LUCIE)
  cy.dc('players-table').should('contain', 'Lucie Martin')
  cy.dc('tab-accounts').click()
  choisir('acc-player', 'Lucie Martin')
  cy.dc('acc-submit').click()
  cy.dc('temp-password').should('be.visible')
}

export function creerMatch(equipe1, equipe2, piste) {
  cy.dc('new-match').click()
  cy.dc('m-date').type(dansNJours(45))
  cy.dc('m-time').type('19:00')
  cy.remplir('m-court', String(piste))
  choisir('m-team1', equipe1)
  choisir('m-team2', equipe2)
  cy.dc('m-submit').click()
}

// Compare le tableau de /results au classement renvoyé par l'API.
export function verifierClassement() {
  cy.lireApi('/results/rankings').then(({ rankings }) => {
    const attendu = rankings.map((r) =>
      [r.position, r.company, r.matches_played, r.wins, r.losses].join(' ')
      + ` ${r.sets_won}/${r.sets_lost} ${r.points}`,
    )
    cy.visit('/results')
    cy.dc('rankings-table')
      .find('tbody tr')
      .should((lignes) => {
        const obtenu = [...lignes].map((l) => [...l.cells].map((c) => c.innerText.trim()).join(' '))
        expect(obtenu).to.deep.equal(attendu)
      })
  })
}
