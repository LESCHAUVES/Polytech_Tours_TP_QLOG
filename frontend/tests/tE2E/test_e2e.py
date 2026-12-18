"""Tests E2E TSP25 à TSP40 (étapes et données : onglet « Tests E2E » de la matrice).

Un test marqué `bug_connu` prouve une anomalie de l'application : il est attendu en échec
(xfail). Le jour où l'anomalie est corrigée il échoue en « XPASS » : retirer le marqueur.
"""
import os
import re
from datetime import date, timedelta

import pytest
from conftest import BASE_URL, JOUEUR, bug_connu, saisir_identifiants, se_connecter
from jose import jwt
from playwright.sync_api import Page, expect

MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet",
        "août", "septembre", "octobre", "novembre", "décembre"]
LUCIE = ("Lucie", "Martin", "Tech Corp", "L200001", "lucie.martin@techcorp.fr")
URL_LOGIN = re.compile(r"/login(\?.*)?$")


def ouvrir_onglet(page: Page, onglet: str):
    page.goto(f"{BASE_URL}/admin")
    page.get_by_test_id(f"tab-{onglet}").click()


def ajouter_joueur(page: Page, prenom, nom, entreprise, licence, email):
    page.get_by_test_id("p-first").fill(prenom)
    page.get_by_test_id("p-last").fill(nom)
    page.get_by_test_id("p-company").fill(entreprise)
    page.get_by_test_id("p-license").fill(licence)
    page.get_by_test_id("p-email").fill(email)
    with page.expect_response("**/players"):
        page.get_by_test_id("p-submit").click()


def ajouter_equipe(page: Page, entreprise, joueur1, joueur2):
    page.get_by_test_id("t-company").fill(entreprise)
    for champ, nom in (("t-p1", joueur1), ("t-p2", joueur2)):
        option = page.get_by_test_id(champ).locator("option", has_text=nom)
        page.get_by_test_id(champ).select_option(value=option.get_attribute("value"))
    page.get_by_test_id("t-submit").click()


def creer_compte_lucie(page: Page) -> str:
    """Ajoute Lucie, crée son compte et renvoie son mot de passe temporaire."""
    ouvrir_onglet(page, "players")
    ajouter_joueur(page, *LUCIE)
    expect(page.get_by_test_id("players-table")).to_contain_text("Lucie Martin")
    page.get_by_test_id("tab-accounts").click()
    page.get_by_test_id("acc-player").select_option(label="Lucie Martin (Tech Corp)")
    page.get_by_test_id("acc-submit").click()
    return page.get_by_test_id("temp-password").locator("code").inner_text()


def creer_match(page: Page, equipe1: str, equipe2: str, piste: int):
    page.get_by_test_id("new-match").click()
    page.get_by_test_id("m-date").fill((date.today() + timedelta(days=45)).isoformat())
    page.get_by_test_id("m-time").fill("19:00")
    page.get_by_test_id("m-court").fill(str(piste))
    for champ, equipe in (("m-team1", equipe1), ("m-team2", equipe2)):
        option = page.get_by_test_id(champ).locator("option", has_text=equipe)
        page.get_by_test_id(champ).select_option(value=option.get_attribute("value"))
    with page.expect_response(lambda r: r.url.endswith("/matches") and r.request.method == "POST"):
        page.get_by_test_id("m-submit").click()


def lire_api(page: Page, chemin: str):
    token = page.evaluate("localStorage.getItem('token')")
    reponse = page.request.get(
        f"http://localhost:8000/api/v1{chemin}", headers={"Authorization": f"Bearer {token}"}
    )
    assert reponse.ok
    return reponse.json()


def lignes(page: Page):
    return page.get_by_test_id("match-row")


# ── TSP25 ──
def test_tsp25_accueil_visiteur(page: Page):
    page.goto(BASE_URL)
    expect(page.get_by_test_id("nav-login")).to_have_text("Se connecter")


@pytest.mark.parametrize("route", ["/planning", "/matches", "/results", "/profile", "/admin"])
def test_tsp25_pages_protegees(page: Page, route: str):
    page.goto(f"{BASE_URL}{route}")
    expect(page).to_have_url(URL_LOGIN)


# ── TSP26 ──
def test_tsp26_connexion_valide(page: Page):
    se_connecter(page, JOUEUR)
    expect(page.get_by_test_id("welcome")).to_contain_text("Bienvenue Jean")


@bug_connu("ANO-012 : L'écran ajoute 1 aux tentatives restantes (LoginView.vue, attempts_remaining + 1)")
def test_tsp26_tentatives_restantes(page: Page):
    page.goto(f"{BASE_URL}/login")
    saisir_identifiants(page, JOUEUR[0], "Mauvais@2025!")
    expect(page.get_by_test_id("login-error")).to_be_visible()
    expect(page.get_by_test_id("attempts")).to_have_text("Tentatives restantes : 4")


@bug_connu("ANO-013 : Blocage au 6e échec au lieu du 5e (TSP66, auth.py : > au lieu de >=)")
def test_tsp26_blocage_au_5e_echec(page: Page):
    page.goto(f"{BASE_URL}/login")
    for _ in range(5):
        saisir_identifiants(page, JOUEUR[0], "Mauvais@2025!")
    expect(page.get_by_test_id("login-error")).to_contain_text("Compte bloqué")


# ── TSP27 ──
def test_tsp27_premier_login(admin_page: Page):
    page = admin_page
    temporaire = creer_compte_lucie(page)
    page.get_by_test_id("logout").click()
    saisir_identifiants(page, LUCIE[4], temporaire)
    expect(page).to_have_url(f"{BASE_URL}/change-password")

    page.get_by_test_id("current").fill(temporaire)
    for nouveau, confirmation, erreur in [
        ("abc", "abc", "12 caractères"),
        ("Nouveau@2026!x", "Nouveau@2026!y", "ne correspondent pas"),
    ]:
        page.get_by_test_id("new").fill(nouveau)
        page.get_by_test_id("confirm").fill(confirmation)
        page.get_by_test_id("submit").click()
        expect(page.get_by_test_id("error")).to_contain_text(erreur)

    page.get_by_test_id("confirm").fill("Nouveau@2026!x")
    page.get_by_test_id("submit").click()
    expect(page).to_have_url(f"{BASE_URL}/profile")


# ── TSP28 ──
def test_tsp28_deconnexion(player_page: Page):
    player_page.get_by_test_id("logout").click()
    expect(player_page).to_have_url(URL_LOGIN)
    player_page.goto(f"{BASE_URL}/matches")
    expect(player_page).to_have_url(URL_LOGIN)


def test_tsp28_jeton_invalide(player_page: Page):
    player_page.evaluate("localStorage.setItem('token', 'abc.def.ghi')")
    player_page.goto(f"{BASE_URL}/matches")
    expect(player_page).to_have_url(URL_LOGIN)


@bug_connu("ANO-014 : Jeton expiré accepté (TSP64, security.py : verify_exp désactivé)")
def test_tsp28_jeton_expire(player_page: Page):
    # Signé avec la vraie clé : sinon il serait refusé pour sa signature, pas pour sa date.
    cle = os.environ.get("SECRET_KEY", "dev-secret-key-change-me-in-production")
    contenu = jwt.get_unverified_claims(player_page.evaluate("localStorage.getItem('token')"))
    expire = jwt.encode({**contenu, "exp": 1700000000}, cle, algorithm="HS256")
    player_page.evaluate("t => localStorage.setItem('token', t)", expire)
    player_page.goto(f"{BASE_URL}/matches")
    expect(player_page).to_have_url(URL_LOGIN)


# ── TSP29 ──
def test_tsp29_cloisonnement_joueur(player_page: Page):
    expect(player_page.get_by_test_id("nav-admin")).to_have_count(0)
    player_page.goto(f"{BASE_URL}/admin")
    expect(player_page).to_have_url(f"{BASE_URL}/")

    player_page.goto(f"{BASE_URL}/matches")
    expect(lignes(player_page).first).to_be_visible()
    boutons = re.compile("Nouveau match|Saisir le score|Annuler|Supprimer")
    expect(player_page.get_by_role("button", name=boutons)).to_have_count(0)


# ── TSP30 ──
def test_tsp30_planning(player_page: Page):
    page = player_page
    page.goto(f"{BASE_URL}/planning")
    rang = date.today().year * 12 + date.today().month - 1

    def verifier_mois(n):
        expect(page.get_by_test_id("month-label")).to_have_text(f"{MOIS[n % 12]} {n // 12}")

    verifier_mois(rang)
    page.get_by_role("button", name="Mois précédent").click()
    verifier_mois(rang - 1)
    page.get_by_role("button", name="Mois suivant").click()
    page.get_by_role("button", name="Mois suivant").click()
    verifier_mois(rang + 1)
    page.get_by_role("button", name="Mois précédent").click()
    verifier_mois(rang)

    evenement = lire_api(page, f"/events?month={date.today():%Y-%m}")["events"][0]
    jours = page.locator("main button:not([disabled])")
    jours.filter(has=page.get_by_test_id("event-dot")).first.click()
    contenu = page.locator("main")
    expect(contenu).to_contain_text(f"Événements du {evenement['event_date']}")
    expect(contenu).to_contain_text(evenement["event_time"])
    for m in evenement["matches"]:
        expect(contenu).to_contain_text(f"Piste {m['court_number']}")
        expect(contenu).to_contain_text(f"{m['team1']['company']} vs {m['team2']['company']}")

    sans_evenement = jours.filter(has_not=page.get_by_test_id("event-dot"))
    sans_evenement.filter(has_text=re.compile(r"^\s*\d+\s*$")).first.click()
    expect(contenu).to_contain_text("Aucun événement ce jour.")


# ── TSP31 ──
@bug_connu("ANO-017 : Le joueur voit tous les matchs par défaut (MatchesView.vue n'envoie pas my_matches)")
def test_tsp31_mes_matchs_par_defaut(player_page: Page):
    player_page.goto(f"{BASE_URL}/matches")
    expect(lignes(player_page).first).to_be_visible()
    expect(lignes(player_page).filter(has_not_text="Tech Corp")).to_have_count(0)


def test_tsp31_tous_les_matchs_et_filtre(player_page: Page):
    player_page.goto(f"{BASE_URL}/matches")
    player_page.get_by_test_id("show-all").check()
    expect(lignes(player_page)).to_have_count(25)
    player_page.get_by_test_id("status-filter").select_option("TERMINE")
    expect(lignes(player_page)).to_have_count(12)
    expect(player_page.get_by_test_id("status-badge")).to_have_text(["Terminé"] * 12)


# ── TSP32 ──
def test_tsp32_creation_match(admin_page: Page):
    admin_page.goto(f"{BASE_URL}/matches")
    expect(lignes(admin_page)).to_have_count(25)
    creer_match(admin_page, "Tech Corp", "Innov Ltd", piste=1)
    expect(admin_page.get_by_test_id("match-notice")).to_have_text("Match créé avec succès.")
    expect(lignes(admin_page)).to_have_count(26)
    # Le plus lointain de la liste triée par date
    expect(lignes(admin_page).last).to_contain_text("Tech Corp")
    expect(lignes(admin_page).last).to_contain_text("À venir")


@bug_connu("ANO-018 : Piste déjà occupée acceptée (create_match n'appelle pas _court_conflict)")
def test_tsp32_piste_occupee_refusee(admin_page: Page):
    admin_page.goto(f"{BASE_URL}/matches")
    creer_match(admin_page, "Tech Corp", "Innov Ltd", piste=1)
    expect(lignes(admin_page)).to_have_count(26)
    creer_match(admin_page, "Tech Corp", "Innov Ltd", piste=1)
    expect(admin_page.get_by_test_id("match-error")).to_be_visible()
    expect(lignes(admin_page)).to_have_count(26)


# ── TSP33 ──
def test_tsp33_saisie_score(admin_page: Page):
    page = admin_page
    classement = lire_api(page, "/results/rankings")["rankings"]
    reponses = ["6-4, 6-3", "4-6, 3-6", "6/4", "6/4"]
    page.on("dialog", lambda d: d.accept(reponses.pop(0)))
    page.goto(f"{BASE_URL}/matches")
    page.get_by_test_id("status-filter").select_option("A_VENIR")
    expect(lignes(page)).to_have_count(12)

    page.get_by_test_id("m-score").first.click()
    expect(page.get_by_test_id("match-notice")).to_have_text("Score enregistré.")
    expect(lignes(page)).to_have_count(11)
    page.get_by_test_id("m-score").first.click()
    expect(page.get_by_test_id("match-error")).to_contain_text("Format de score invalide")
    page.get_by_test_id("status-filter").select_option("TERMINE")
    expect(page.get_by_test_id("status-badge")).to_have_text(["Terminé"] * 13)

    nouveau = lire_api(page, "/results/rankings")["rankings"]
    assert nouveau != classement
    page.goto(f"{BASE_URL}/results")
    verifier_classement(page, nouveau)


def verifier_classement(page: Page, classement):
    attendu = [
        f"{r['position']} {r['company']} {r['matches_played']} {r['wins']} {r['losses']} "
        f"{r['sets_won']}/{r['sets_lost']} {r['points']}"
        for r in classement
    ]
    rangees = page.get_by_test_id("rankings-table").locator("tbody tr")
    expect(rangees).to_have_count(len(attendu))
    expect(rangees.first).to_contain_text(classement[0]["company"])
    assert [" ".join(t.split()) for t in rangees.all_inner_texts()] == attendu


# ── TSP34 ──
def test_tsp34_annulation_et_suppression(admin_page: Page):
    page = admin_page
    page.on("dialog", lambda d: d.accept())
    page.goto(f"{BASE_URL}/matches")
    page.get_by_test_id("status-filter").select_option("A_VENIR")
    expect(lignes(page)).to_have_count(12)
    page.get_by_role("button", name="Annuler").first.click()
    expect(page.get_by_test_id("match-notice")).to_have_text("Match annulé.")
    expect(lignes(page)).to_have_count(11)
    page.get_by_test_id("m-delete").first.click()
    expect(page.get_by_test_id("match-notice")).to_have_text("Match supprimé.")
    expect(lignes(page)).to_have_count(10)


@bug_connu("ANO-005 : un match annulé est affiché « À venir »")
def test_tsp34_badge_annule(admin_page: Page):
    admin_page.goto(f"{BASE_URL}/matches")
    admin_page.get_by_test_id("status-filter").select_option("ANNULE")
    expect(lignes(admin_page)).to_have_count(1)
    expect(admin_page.get_by_test_id("status-badge")).to_have_text("Annulé")


# ── TSP35 ──
def test_tsp35_gestion_joueurs(admin_page: Page):
    page = admin_page
    page.on("dialog", lambda d: d.accept())
    ouvrir_onglet(page, "players")
    ajouter_joueur(page, *LUCIE)
    ligne = page.get_by_test_id("players-table").locator("tr", has_text="Lucie Martin")
    expect(ligne).to_have_count(1)
    ajouter_joueur(page, "Tom", "Bernard", "Tech Corp", "L12", "tom.bernard@techcorp.fr")
    expect(page.get_by_test_id("admin-error")).to_contain_text("format LXXXXXX")
    ligne.get_by_role("button", name="Supprimer").click()
    expect(ligne).to_have_count(0)


# ── TSP36 ──
def test_tsp36_equipes_et_poules(admin_page: Page):
    page = admin_page
    equipes = {
        "Alpha": ("Ana Roy", "Bob Roy"), "Beta": ("Cara Lim", "Dan Lim"),
        "Gamma": ("Eva Ruiz", "Fred Ruiz"), "Delta": ("Gil Noel", "Hugo Noel"),
        "Epsilon": ("Ida Moss", "Jim Moss"), "Zeta": ("Kim Vidal", "Leo Vidal"),
    }
    ouvrir_onglet(page, "players")
    numero = 300001
    for entreprise, joueurs in equipes.items():
        for joueur in joueurs:
            prenom, nom = joueur.split()
            email = f"{prenom}.{nom}@{entreprise}.fr".lower()
            ajouter_joueur(page, prenom, nom, entreprise, f"L{numero}", email)
            expect(page.get_by_test_id("players-table")).to_contain_text(joueur)
            numero += 1

    page.get_by_test_id("tab-teams").click()
    for entreprise, joueurs in equipes.items():
        ajouter_equipe(page, entreprise, *joueurs)
        expect(page.get_by_test_id("teams-table")).to_contain_text(entreprise)

    page.get_by_test_id("tab-pools").click()
    page.get_by_test_id("pool-name").fill("Poule C")
    options = page.get_by_test_id("pool-teams").locator("option")
    valeurs = [options.filter(has_text=e).get_attribute("value") for e in equipes]
    page.get_by_test_id("pool-teams").select_option(value=valeurs)
    page.get_by_test_id("pool-submit").click()
    expect(page.get_by_text("Poule C (6 équipes)")).to_be_visible()


# ── TSP37 ──
def test_tsp37_mot_de_passe_temporaire_affiche(admin_page: Page):
    assert len(creer_compte_lucie(admin_page)) >= 12


@bug_connu("ANO-016 : Le mot de passe temporaire reste affiché au retour sur l'onglet Comptes (AdminView.vue)")
def test_tsp37_affiche_une_seule_fois(admin_page: Page):
    creer_compte_lucie(admin_page)
    admin_page.get_by_test_id("tab-players").click()
    admin_page.get_by_test_id("tab-accounts").click()
    expect(admin_page.get_by_test_id("temp-password")).to_be_hidden()


# ── TSP38 ──
@bug_connu("ANO-015 : XSS stockée via le nom d'entreprise (TSP67, v-html dans AdminView et MatchesView)")
def test_tsp38_nom_malveillant(admin_page: Page):
    page = admin_page
    piege = "Acme<img src=x onerror=alert(1)>"
    alertes = []
    # Alerte notée sans ouvrir de fenêtre : ouverte pendant un goto, elle bloquait la navigation.
    page.add_init_script("window.alert = m => console.log('ALERTE ' + m)")
    page.on("console", lambda c: alertes.append(c.text) if c.text.startswith("ALERTE") else None)
    ouvrir_onglet(page, "players")
    ajouter_joueur(page, "Ana", "Roy", piege, "L300101", "ana.roy@acme.fr")
    expect(page.get_by_test_id("players-table")).to_contain_text("Ana Roy")
    ajouter_joueur(page, "Bob", "Roy", piege, "L300102", "bob.roy@acme.fr")
    page.get_by_test_id("tab-teams").click()
    ajouter_equipe(page, piege, "Ana Roy", "Bob Roy")
    tableau = page.get_by_test_id("teams-table")
    expect(tableau).to_contain_text("Ana Roy & Bob Roy")

    page.goto(f"{BASE_URL}/matches")
    creer_match(page, "Acme", "Tech Corp", piste=3)
    expect(lignes(page).last).to_contain_text("Ana Roy & Bob Roy")
    assert alertes == []
    expect(lignes(page).last).to_contain_text(piege)


# ── TSP39 ──
def test_tsp39_resultats(player_page: Page):
    page = player_page
    page.goto(f"{BASE_URL}/results")
    stats = lire_api(page, "/results/my-results")["statistics"]
    for libelle, valeur in [
        ("Matchs joués", stats["total_matches"]),
        ("Victoires", stats["wins"]),
        ("Défaites", stats["losses"]),
        ("Taux de victoire", f"{stats['win_rate']:g}%"),
    ]:
        carte = page.locator(".card", has=page.get_by_text(libelle, exact=True))
        expect(carte.locator("p").first).to_have_text(str(valeur))
    verifier_classement(page, lire_api(page, "/results/rankings")["rankings"])


# ── TSP40 ──
def test_tsp40_profil(player_page: Page):
    player_page.goto(f"{BASE_URL}/profile")
    player_page.get_by_test_id("first-name").fill("Jeannot")
    player_page.get_by_test_id("save").click()
    expect(player_page.get_by_test_id("success")).to_have_text("Profil mis à jour.")
    expect(player_page.locator("input[disabled]")).to_have_value(re.compile(r"^L\d{6}$"))


def test_tsp40_moins_de_16_ans_refuse(player_page: Page):
    player_page.goto(f"{BASE_URL}/profile")
    recente = (date.today() - timedelta(days=11 * 365)).isoformat()
    player_page.get_by_test_id("birth-date").fill(recente)
    player_page.get_by_test_id("save").click()
    expect(player_page.get_by_test_id("error")).to_contain_text("16 ans")
