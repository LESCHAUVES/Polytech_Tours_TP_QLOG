"""Tests d'accessibilité TSP41 à TSP50 (WCAG 2.1 AA), onglet « Tests E2E » de la matrice."""
import re
from datetime import datetime

import pytest
from axe_playwright_python.sync_playwright import Axe
from conftest import ADMIN, BASE_URL, JOUEUR, bug_connu, saisir_identifiants, se_connecter
from playwright.sync_api import Page, expect

# « /admin#teams » = onglet Équipes ; « /matches#new » = formulaire Nouveau match ouvert
PAGES = ["/", "/login", "/planning", "/matches#new", "/results", "/profile", "/change-password",
         "/admin#players", "/admin#teams", "/admin#pools", "/admin#accounts"]
LIBELLES = "ANO-002 / ANO-003 : champs sans libellé relié"
WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]


def pages(bugs=None):
    """Paramètres de test : toutes les pages, avec leur anomalie connue éventuelle."""
    bugs = bugs or {}
    return pytest.mark.parametrize(
        "cible", [pytest.param(p, marks=bug_connu(bugs[p]) if p in bugs else ()) for p in PAGES]
    )


def ouvrir(page: Page, cible: str):
    """Ouvre la page en administrateur (sauf /login) et attend ses données."""
    chemin, _, partie = cible.partition("#")
    if chemin != "/login":
        se_connecter(page, ADMIN)
    page.goto(f"{BASE_URL}{chemin}", wait_until="networkidle")
    expect(page.locator("main h1")).to_be_visible()
    if chemin == "/admin":
        page.get_by_test_id(f"tab-{partie}").click()
    elif partie == "new":
        page.get_by_test_id("new-match").click()


def violations_axe(page: Page, options: dict) -> list[str]:
    resultat = Axe().run(page, options=options).response
    return [f"{v['id']} : {n['target']}" for v in resultat["violations"] for n in v["nodes"]]


# ── TSP41 (hors contraste, vérifié par TSP42) ──
@pages({
    "/login": LIBELLES, "/matches#new": LIBELLES, "/profile": LIBELLES,
    "/change-password": LIBELLES, "/admin#teams": LIBELLES, "/admin#pools": LIBELLES,
    "/admin#accounts": LIBELLES,
    "/planning": "ANO-021 : Cases vides du calendrier : boutons sans nom",
})
def test_tsp41_scan_axe(page: Page, cible: str):
    # Date fixe : un mois qui commence un lundi n'a pas de case vide dans le calendrier.
    page.clock.set_fixed_time(datetime(2027, 1, 15))
    ouvrir(page, cible)
    regles = {"runOnly": {"type": "tag", "values": WCAG},
              "rules": {"color-contrast": {"enabled": False}}}
    assert violations_axe(page, regles) == []


# ── TSP42 ──
@pages({"/matches#new": "ANO-020 : Texte trop clair sur /matches : « vs » et bouton Annuler"})
def test_tsp42_contraste_texte(page: Page, cible: str):
    ouvrir(page, cible)
    assert violations_axe(page, {"runOnly": {"type": "rule", "values": ["color-contrast"]}}) == []


# ── TSP43 ──
@pages({p: "ANO-019 : Le menu connecté déborde à 320 px (NavBar.vue)" for p in PAGES if p != "/login"})
def test_tsp43_reflow_320px(page: Page, cible: str):
    page.set_viewport_size({"width": 320, "height": 640})
    ouvrir(page, cible)
    assert page.evaluate("document.documentElement.scrollWidth") <= 320


# ── TSP44 ──
@pages({p: LIBELLES for p in PAGES if p not in ("/", "/planning", "/results")})
def test_tsp44_libelles_des_champs(page: Page, cible: str):
    ouvrir(page, cible)
    # Un placeholder disparaît à la saisie : il ne compte pas comme libellé.
    sans_libelle = page.locator("main").locator("input, select, textarea").evaluate_all(
        """champs => champs.filter(c => c.checkVisibility() && !c.labels.length
            && !c.ariaLabel && !c.getAttribute('aria-labelledby'))
            .map(c => c.dataset.cy || c.outerHTML)"""
    )
    assert sans_libelle == []


# ── TSP45 ──
def erreur_login(page):
    page.goto(f"{BASE_URL}/login")
    saisir_identifiants(page, JOUEUR[0], "Mauvais@2025!")
    return "login-error", "password"


def erreur_licence(page):
    ouvrir(page, "/admin#players")
    for champ, valeur in [("p-first", "Tom"), ("p-last", "Bernard"), ("p-company", "Tech Corp"),
                          ("p-license", "L12"), ("p-email", "tom.bernard@techcorp.fr")]:
        page.get_by_test_id(champ).fill(valeur)
    page.get_by_test_id("p-submit").click()
    return "admin-error", "p-license"


def erreur_naissance(page):
    ouvrir(page, "/profile")
    page.get_by_test_id("birth-date").fill("2015-01-01")
    page.get_by_test_id("save").click()
    return "error", "birth-date"


def erreur_mot_de_passe(page):
    ouvrir(page, "/change-password")
    for champ, valeur in [("current", ADMIN[1]), ("new", "abc"), ("confirm", "abc")]:
        page.get_by_test_id(champ).fill(valeur)
    page.get_by_test_id("submit").click()
    return "error", "new"


@bug_connu("ANO-010 : messages d'erreur non annoncés ni reliés au champ")
@pytest.mark.parametrize(
    "provoquer", [erreur_login, erreur_licence, erreur_naissance, erreur_mot_de_passe]
)
def test_tsp45_annonce_des_erreurs(page: Page, provoquer):
    message, champ = provoquer(page)
    page.get_by_test_id(message).wait_for()
    annonce = page.get_by_test_id(message).evaluate("m => !!m.closest('[role=alert], [aria-live]')")
    assert annonce, "message sans role=alert ni aria-live"
    expect(page.get_by_test_id(champ)).to_have_attribute("aria-invalid", "true")
    expect(page.get_by_test_id(champ)).to_have_attribute("aria-describedby", re.compile("."))


# ── TSP46 ──
@bug_connu("ANO-011 : les jours n'annoncent ni leur date complète ni leurs événements")
def test_tsp46_calendrier(page: Page):
    ouvrir(page, "/planning")
    mois = page.get_by_test_id("month-label").inner_text()
    jour = page.locator("main button", has=page.get_by_test_id("event-dot")).first
    jour.wait_for()
    expect(jour).to_have_accessible_name(re.compile(rf"\d+ {mois}, \d+ événement", re.I))
    jour.click()
    expect(jour).to_have_attribute(re.compile("aria-(pressed|selected)"), "true")


# ── TSP47 ──
@bug_connu("ANO-022 : Boutons « Supprimer » tous identiques : l'élément visé n'est pas annoncé")
def test_tsp47_boutons_explicites(page: Page):
    ouvrir(page, "/admin#players")
    ligne = page.get_by_test_id("players-table").locator("tr", has_text="Jean Joueur")
    expect(ligne.get_by_role("button")).to_have_accessible_name(re.compile("Jean Joueur"))


@bug_connu("ANO-023 : Onglets d'administration sans role=tab ni aria-selected")
def test_tsp47_onglets(page: Page):
    ouvrir(page, "/admin#players")
    expect(page.get_by_role("tab")).to_have_count(4)
    expect(page.get_by_role("tab", name="Joueurs", selected=True)).to_have_count(1)


def test_tsp47_entetes_de_tableau(page: Page):
    ouvrir(page, "/admin#players")
    expect(page.get_by_role("columnheader", name="Nom", exact=True)).to_be_visible()


# ── TSP48 ──
@pages({"/": "ANO-024 : Accueil : titres h3 juste après le h1"})
def test_tsp48_structure(page: Page, cible: str):
    ouvrir(page, cible)
    expect(page.locator("html")).to_have_attribute("lang", "fr")
    expect(page.locator("nav")).to_have_count(1)
    expect(page.locator("main")).to_have_count(1)
    niveaux = page.locator("h1, h2, h3, h4, h5, h6").evaluate_all(
        "titres => titres.filter(t => t.checkVisibility()).map(t => +t.tagName[1])"
    )
    assert niveaux.count(1) == 1, niveaux
    assert all(b - a <= 1 for a, b in zip(niveaux, niveaux[1:])), f"saut de niveau : {niveaux}"


@bug_connu("ANO-009 : titre de page identique partout")
def test_tsp48_titres_de_page_differents(page: Page):
    se_connecter(page, ADMIN)
    titres = set()
    chemins = ["/", "/planning", "/matches", "/results", "/profile", "/admin"]
    for chemin in chemins:
        page.goto(f"{BASE_URL}{chemin}")
        expect(page.locator("main h1")).to_be_visible()
        titres.add(page.title())
    assert len(titres) == len(chemins), titres


@bug_connu("ANO-025 : Emojis décoratifs lus par les lecteurs d'écran (pas de aria-hidden)")
def test_tsp48_emojis_masques(page: Page):
    ouvrir(page, "/")
    emojis = page.locator("body *").evaluate_all(
        r"""els => els.filter(e => !e.closest('[aria-hidden=true]') && [...e.childNodes].some(
            n => n.nodeType === 3 && /\p{Extended_Pictographic}/u.test(n.data)))
            .map(e => e.textContent.trim())"""
    )
    assert emojis == []


# ── TSP49 ──
@bug_connu("ANO-026 : Pas de lien « Aller au contenu » en premier")
def test_tsp49_lien_evitement(page: Page):
    page.goto(f"{BASE_URL}/login")
    expect(page.get_by_test_id("email")).to_be_visible()
    page.keyboard.press("Tab")
    expect(page.locator(":focus")).to_have_text("Aller au contenu")


def test_tsp49_connexion_au_clavier(page: Page):
    page.goto(f"{BASE_URL}/login")
    page.get_by_test_id("email").focus()
    page.keyboard.type(ADMIN[0])
    page.keyboard.press("Tab")
    page.keyboard.type(ADMIN[1])
    page.keyboard.press("Tab")
    expect(page.get_by_test_id("submit")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.get_by_test_id("welcome")).to_be_visible()


@pages()
def test_tsp49_tout_est_atteint_dans_l_ordre(page: Page, cible: str):
    """Tab passe sur chaque lien, bouton et champ visible, dans l'ordre de la page."""
    ouvrir(page, cible)
    attendu = page.evaluate(
        """() => {
            document.activeElement.blur();
            window.cibles = [...document.querySelectorAll('a[href], button, input, select, textarea')]
                .filter(e => e.checkVisibility() && !e.disabled);
            window.atteints = [];
            document.addEventListener('focusin', e => atteints.push(cibles.indexOf(e.target)));
            // Point de départ : début du document, pas le dernier élément cliqué.
            document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute('tabindex');
            atteints.length = 0;
            return cibles.length;
        }"""
    )
    # Un champ date ou heure prend plusieurs Tab (jour, mois, année).
    for _ in range(attendu + 10):
        page.keyboard.press("Tab")
    atteints = page.evaluate("atteints.filter((x, i) => x >= 0 && atteints.indexOf(x) === i)")
    assert atteints == list(range(attendu))


# ── TSP50 ──
@bug_connu("ANO-027 : Aucun attribut autocomplete sur les champs d'identité")
@pytest.mark.parametrize("cible, attendus", [
    ("/login", {"email": "username|email", "password": "current-password"}),
    ("/change-password", {"current": "current-password", "new": "new-password",
                          "confirm": "new-password"}),
    ("/profile", {"first-name": "given-name", "last-name": "family-name", "email": "email",
                  "birth-date": "bday"}),
])
def test_tsp50_autocompletion(page: Page, cible: str, attendus: dict):
    ouvrir(page, cible)
    obtenus = {c: page.get_by_test_id(c).get_attribute("autocomplete") or "" for c in attendus}
    faux = {c: v for c, v in obtenus.items() if not re.fullmatch(attendus[c], v)}
    assert faux == {}
