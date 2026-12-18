"""Outils communs aux tests E2E (TSP25 à TSP50).

Pré-requis : `python seed.py`, backend sur le port 8000, frontend sur le port 5173.
"""
import re
import sqlite3
from contextlib import closing
from pathlib import Path

import pytest
from playwright.sync_api import Page, expect

# localhost et pas 127.0.0.1 : c'est la seule origine autorisée par le CORS du backend.
BASE_URL = "http://localhost:5173"
BASE_SQLITE = Path(__file__).resolve().parents[3] / "backend" / "padel_corpo.db"

# Comptes créés par backend/seed.py
JOUEUR = ("joueur@padel.com", "Joueur@2025!")
ADMIN = ("admin@padel.com", "Admin@2025!")


def bug_connu(raison):
    """Attendu en échec : le test prouve une anomalie de l'application (voir test_e2e.py)."""
    return pytest.mark.xfail(reason=raison, raises=AssertionError, strict=True)


def _copier(source, destination):
    with closing(sqlite3.connect(source)) as s, closing(sqlite3.connect(destination)) as d:
        s.backup(d)


@pytest.fixture(scope="session")
def base_initiale(tmp_path_factory):
    assert BASE_SQLITE.exists(), "Base absente : lancer `python seed.py` dans backend/"
    copie = tmp_path_factory.mktemp("base") / "initiale.db"
    _copier(BASE_SQLITE, copie)
    return copie


@pytest.fixture(autouse=True)
def restaurer_base(base_initiale):
    """Chaque test repart de la base du seed : un compte bloqué ne gêne pas le test suivant."""
    yield
    _copier(base_initiale, BASE_SQLITE)


@pytest.fixture(scope="session", autouse=True)
def attribut_de_test(playwright):
    """Les pages Vue identifient leurs éléments avec data-cy : get_by_test_id("email")."""
    playwright.selectors.set_test_id_attribute("data-cy")


def saisir_identifiants(page: Page, email: str, mot_de_passe: str):
    """Remplit /login, valide et attend la réponse de l'API."""
    # Par data-cy : les libellés ne sont pas reliés aux champs (ANO-002), get_by_label échoue.
    page.get_by_test_id("email").fill(email)
    page.get_by_test_id("password").fill(mot_de_passe)
    with page.expect_response("**/auth/login"):
        page.get_by_test_id("submit").click()


def se_connecter(page: Page, compte):
    page.goto(f"{BASE_URL}/login")
    saisir_identifiants(page, *compte)
    expect(page.get_by_test_id("logout")).to_be_visible()
    expect(page).not_to_have_url(re.compile("/login"))


@pytest.fixture
def player_page(page: Page) -> Page:
    """Page authentifiée en tant que joueur (Jean Joueur, équipe Tech Corp)."""
    se_connecter(page, JOUEUR)
    return page


@pytest.fixture
def admin_page(page: Page) -> Page:
    """Page authentifiée en tant qu'administrateur."""
    se_connecter(page, ADMIN)
    return page
