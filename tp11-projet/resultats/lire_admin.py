"""Outil de capture (hors enonce) : se connecte a l'administration Django et affiche la
liste des verifications, comme on la voit dans le navigateur.
Usage : python resultats/lire_admin.py MOT_DE_PASSE   (compte prof)"""
import re
import sys

import requests

BASE = "http://127.0.0.1:8080/admin/"
s = requests.Session()
page = s.get(BASE + "login/", timeout=10).text
jeton = re.search(r'name="csrfmiddlewaretoken" value="([^"]+)"', page).group(1)
s.post(BASE + "login/?next=/admin/", timeout=10, headers={"Referer": BASE + "login/"},
       data={"csrfmiddlewaretoken": jeton, "username": "prof", "password": sys.argv[1]})
r = s.get(BASE + "fraude/verification/", timeout=10)
print("Administration, liste des verifications :", r.status_code)
for ligne in re.findall(r'<tr>(.*?)</tr>', r.text, re.S)[1:]:
    cellules = re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', ligne, re.S)
    textes = []
    for c in cellules[1:]:                            # la 1re cellule est la case a cocher
        icone = re.search(r'alt="(True|False)"', c)
        t = icone.group(1) if icone else re.sub(r"<[^>]+>", "", c)
        textes.append(t.replace("True", "oui").replace("False", "non").strip())
    print("  ".join(textes))
