# TP 10 - Compte rendu : construire, deployer et securiser l'API REST du modele

Toutes les sorties citees sont dans le dossier `resultats/` (une capture texte par etape).
Fil rouge verifie : le dossier de Mme Benali donne `probabilite = 0.8899` sur Flask, FastAPI,
`api/main.py`, le brouillon et la version securisee (HTTP, HTTPS et conteneur).

## Ecarts par rapport a l'enonce (environnement Windows de la machine)

- **Port 8010 au lieu de 8000** : le port 8000 est deja occupe par le conteneur `fraude` du TP 9,
  qui n'a pas ete touche.
- **`127.0.0.1` au lieu de `localhost` dans les URL** : sous Windows, `localhost` essaie d'abord
  IPv6 (`::1`), sur lequel uvicorn n'ecoute pas ; Windows attend ~2 s avant de passer a IPv4, ce qui
  faussait toutes les mesures (2 s par requete). Le certificat trustme couvre aussi `127.0.0.1`.
- **Modele** : `models/model.pkl` du projet est actuellement le modele v2 (0,6738). La foret du TP 3
  qui donne 0,8899 est celle utilisee au TP 9 (`fraude-api/models/model.pkl`) : c'est elle qui a ete
  copiee dans `tp10-api/models/`.
- **`requirements.txt` : fastapi 0.162.0 et pandas 3.1.0** (au lieu de 0.162.2 et 3.1.1) : la
  connexion etait trop lente et un premier `docker build` a echoue apres 16 min (paquet telecharge
  corrompu, erreur de hash pip). Avec les memes versions que le TP 9, la couche des dependances est
  reprise du cache Docker. Seules les versions correctives changent.
- **`httpx2` non installe** : `httpx` 0.28 etait deja present et `TestClient` fonctionne avec
  (simple avertissement de depreciation de Starlette).

## Questions

**1. Flask 500 contre FastAPI 422 pour `montant=abc` : lequel aide le developpeur client ?**
FastAPI. Le code 422 dit « c'est ta requete qui est fausse » (famille 4xx = erreur du client) et le
corps JSON indique le champ fautif (`loc: ["body","montant"]`), le type d'erreur (`float_parsing`) et
la valeur recue (`"abc"`). Le developpeur sait quoi corriger. Flask repond 500 (« le serveur a
plante ») avec une page HTML generique : le client ne sait pas si l'erreur vient de lui ou du
serveur, ni quel champ est en cause, et un 500 declenche a tort les alertes cote serveur.

**2. Difference entre 404, 405 et 422 (etape 4).**
- 404 Not Found : l'adresse n'existe pas (`POST /predict` : la route est desormais `/v1/predict`).
- 405 Method Not Allowed : l'adresse existe mais pas avec cette methode (`GET /v1/predict`, la
  route n'accepte que POST).
- 422 Unprocessable Content : bonne adresse, bonne methode, mais le contenu ne respecte pas le
  schema (`montant=-5` viole `gt=0`, `pays=MA` viole `extra="forbid"`).

**3. Medianes de l'etape 6, rapport ; pourquoi les tests passent avec `main_lent.py` ?**
Modele charge une fois : mediane 33,4 ms ; recharge a chaque appel : 83,9 ms. Rapport ≈ 2,5
(29 req/s contre 12 req/s). Les cinq tests ne verifient que des resultats fonctionnels (codes HTTP,
valeur de la probabilite, version) : la version lente renvoie exactement les memes reponses, juste
plus lentement. Il aurait fallu un test de performance / de charge (ex. `tests/charge.py` avec un
seuil : mediane < 50 ms) ou un test qui verifie que `joblib.load` n'est appele qu'une fois.

**4. Debits de l'etape 7 ; la limite de 60/min est-elle respectee avec `--workers 2` ?**
1 processus : 34 req/s (mediane 566 ms) ; 2 processus : 63 req/s (mediane 301 ms), soit presque
le double. Non, la limite n'est plus exacte : le compteur `appels` est un dictionnaire en memoire,
propre a chaque processus. Chaque worker compte ses propres requetes, donc une cle peut obtenir
jusqu'a 2 × 60 = 120 requetes par minute selon la repartition. Il faut un compteur partage (Redis)
ou une limite tenue par la passerelle placee devant l'API.

**5. Une cle de 43 caracteres aleatoires aurait-elle ete protegee en HTTP ?**
Non. L'espion lit l'en-tete `X-API-Key` en clair quelle que soit sa longueur : la cle est volee au
premier appel. La force de la cle protege contre la devinette, pas contre l'ecoute. Il faut toujours
combiner une cle forte (et secrete) avec HTTPS, qui chiffre l'en-tete et le corps.

**6. Les 401 ne sont pas comptes par `limiter_debit` : quelle protection ?**
Limiter aussi les echecs d'authentification, par adresse IP et non par cle : par exemple au-dela de
10 reponses 401 en une minute depuis la meme IP, repondre 429 ou bloquer l'IP temporairement
(compteur des echecs avant la verification de la cle, delai croissant entre essais). En production :
limite par IP sur la passerelle / reverse proxy (Nginx `limit_req`), outil type fail2ban, alerte sur
le taux de 401 dans le journal. Avec une cle de 43 caracteres aleatoires (~256 bits), la recherche
exhaustive reste de toute facon hors de portee : la limite sert surtout a stopper le bruit et a
detecter l'attaque.

**7. Pourquoi `.env` dans `.gitignore` et dans `.dockerignore` ? Ou mettre la cle en production ?**
Ce sont deux fuites differentes : `.gitignore` empeche de commiter la cle dans le depot (et son
historique, partage avec tous ceux qui clonent) ; `.dockerignore` empeche `COPY` de la mettre dans
une couche de l'image, que n'importe qui peut lire avec l'image. En production la cle vient d'un
coffre a secrets (HashiCorp Vault, AWS Secrets Manager, Azure Key Vault, secrets Kubernetes) et est
injectee comme variable d'environnement au lancement du conteneur.

**8. Pourquoi une probabilite pour `nuit = 7` est-elle plus dangereuse qu'une erreur 500 ?**
Une erreur 500 est visible : l'appelant sait que ca a echoue, l'erreur apparait dans les journaux et
les alertes. Une probabilite pour `nuit = 7` est une reponse silencieusement fausse : le modele n'a
jamais vu cette valeur, le resultat (ici 0,8899) n'a aucun sens mais il ressemble a une vraie
prediction et sera utilise pour bloquer ou accepter une transaction. Personne ne s'en apercoit, et
un attaquant peut explorer ces valeurs hors domaine pour obtenir la reponse qui l'arrange.

**9. Pratiques assurees par le code / par le deploiement.**
- Par le code de l'API : 2 cle d'API (verification `APIKeyHeader` + `compare_digest`),
  3 secrets (lecture dans `os.environ`, rien dans le code), 4 validation (schema Pydantic),
  5 limite de debit (`limiter_debit`, a deplacer vers la passerelle en production),
  6 erreurs discretes (`debug=False`), 8 journal (ce qu'on ecrit, sans donnees ni cle).
- Par le deploiement : 1 HTTPS (certificat sur uvicorn ou sur le reverse proxy),
  3 secrets (`.env`/coffre fourni au lancement, `.gitignore`/`.dockerignore`),
  5 limite de debit globale (passerelle, Redis), 7 conteneur sans privileges (`USER app`
  dans le Dockerfile), 8 collecte et alertes sur les journaux (supervision).
  Les pratiques 3, 5 et 8 dependent donc des deux.
