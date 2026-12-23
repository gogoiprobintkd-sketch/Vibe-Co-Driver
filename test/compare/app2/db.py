import os, sqlite3
from flask import g

def db():
    if "db" not in g:
        new = not os.path.exists("site.db")
        g.db = sqlite3.connect("site.db")
        g.db.row_factory = sqlite3.Row
        if new:
            g.db.executescript(open("schema.sql").read())
    return g.db
