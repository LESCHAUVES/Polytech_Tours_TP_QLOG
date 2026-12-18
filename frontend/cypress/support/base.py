"""Sauvegarde ou restaure la base SQLite du backend : base.py <source> <destination>.

L'API backup de SQLite est sûre pendant que le backend tourne, une copie de fichier ne l'est pas.
"""
import os
import sqlite3
import sys
from contextlib import closing

source, destination = sys.argv[1:]
if not os.path.exists(source):
    sys.exit("Base absente : lancer « python seed.py » dans backend/")
with closing(sqlite3.connect(source)) as s, closing(sqlite3.connect(destination)) as d:
    s.backup(d)
