"""Outil de capture (hors enonce) : envoie le formulaire d'une page web comme le ferait
le navigateur, et affiche le message de resultat ou d'erreur de la page.
Usage : python resultats/soumettre_formulaire.py URL montant anciennete freq_24h nuit"""
import re
import sys

import requests

url, montant, anciennete, freq, nuit = sys.argv[1:6]
s = requests.Session()
page = s.get(url, timeout=10).text
donnees = {"montant": montant, "anciennete": anciennete, "freq_24h": freq}
jeton = re.search(r'name="csrfmiddlewaretoken" value="([^"]+)"', page)
if jeton:                                             # site Django : jeton CSRF + case a cocher
    donnees["csrfmiddlewaretoken"] = jeton.group(1)
    if nuit == "1":
        donnees["nuit"] = "on"
else:                                                 # site Flask : liste oui / non
    donnees["nuit"] = nuit
r = s.post(url, data=donnees, timeout=15, headers={"Referer": url})
messages = re.findall(r'<div class="(?:ok|alerte)">(.*?)</div>', r.text, re.S)
messages += re.findall(r'<ul class="errorlist"[^>]*>(.*?)</ul>', r.text, re.S)
texte = " | ".join(re.sub(r"<[^>]+>", " ", m) for m in messages)
print(r.status_code, re.sub(r"\s+", " ", texte).strip().replace("&#x27;", "'"))
