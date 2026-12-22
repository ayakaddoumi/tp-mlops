# TP 11 - Compte rendu : applications web et mobile pour le modele

Sorties de chaque etape : `resultats/etapeNN-*.txt` ; captures : `resultats/captures/`.
Fil rouge verifie : Mme Benali obtient 0,8899 partout (API locale et en conteneur, Flask v1 et v2,
Django, application React Native et application Flutter dans Chrome).

## Deroulement et ecarts
- Les deux projets mobiles (`app_fraude` Flutter, `app_mobile` React Native) existaient deja
  (etape 10 faite) : leurs fichiers generes ont ete remplaces comme le demande l'enonce
  (`lib/main.dart`, `App.js`). Parcours retenu : React Native ; Flutter a aussi ete ecrit et teste.
- Les clics et saisies dans les pages (Flask, Django, applications) ont ete joues dans Chrome sans
  fenetre, pilote par le protocole DevTools (`resultats/capture_ecran.mjs`), ce qui a produit les
  captures. L'etat « chargement » est capture avec une latence reseau simulee de 1,5 s.
- Flutter : l'application a ete compilee avec `flutter build web` et servie sur le port 8082
  (meme origine que `flutter run -d chrome --web-port 8082`).
- Test 8 (telephone en mode avion) non joue : aucun telephone pendant la seance.
- Le compte d'administration Django s'appelle `prof` ; son mot de passe n'est ecrit dans aucun fichier.
- Sous Windows, `localhost` essaie d'abord IPv6 (::1) alors que l'API locale n'ecoute qu'en IPv4 :
  certains appels locaux prennent ~2 s de plus (ex. cas 4 de l'essai Flutter : 2070 ms). Sans effet
  sur les resultats ; le conteneur Docker, lui, ecoute sur les deux.

## Questions

**1. Flask v1 : pourquoi le modele ne proteste-t-il pas pour -5 ? Ou verifie-t-on maintenant ?**
Un modele de ML n'a aucune notion de validite : il recoit quatre nombres et calcule une sortie,
meme pour des valeurs qu'il n'a jamais vues (une foret d'arbres compare juste -5 a ses seuils et
tombe dans une feuille « montant faible » : 0,0011). La seule verification de la v1 etait « est-ce
un nombre ? ». Maintenant on verifie : dans l'API (schema Pydantic : bornes + `extra="forbid"`,
422), dans Flask v2 (dictionnaire `BORNES`), dans le formulaire Django (`min_value`/`max_value`),
dans le navigateur (champs `type=number` avec `min`/`max` generes par Django), et les applications
mobiles s'appuient sur l'API (422 -> « Donnees saisies invalides. »).

**2. Flask charge model.pkl, Django appelle l'API : nouvelle version du modele ?**
Avec Flask, chaque application qui embarque le modele doit etre modifiee et redeployee (copie du
fichier, memes versions de scikit-learn, memes verifications a recopier) : trois applications =
trois copies a tenir a jour, avec un risque de versions differentes en meme temps. Avec Django, on
ne redeploie que l'API : toutes les applications qui l'appellent utilisent la nouvelle version
immediatement, sans modification, tant que le contrat ne change pas ; `version_modele` dans la
reponse dit quelle version a repondu.

**3. Roles de models.py, forms.py, views.py, urls.py, admin.py ; ce que garde la base.**
`models.py` : la table `Verification` de la base (une ligne par verification) ; `forms.py` : les
champs du formulaire et leurs bornes, verifies par Django ; `views.py` : la fonction de la page
(valide le formulaire, appelle l'API avec la cle, enregistre le resultat) ; `urls.py` : quelle
adresse appelle quelle vue (`/` et `/admin/`) ; `admin.py` : affiche l'historique dans
l'administration. La base garde les donnees du dossier (montant, anciennete, freq_24h, nuit) avec
le resultat et la reference ; le journal de l'API ne garde que id, version, probabilite et duree.
Le site metier a besoin de l'historique des dossiers (et en a la responsabilite) ; l'API, service
technique partage, ne doit pas stocker de donnees personnelles dans ses journaux (cours P08).

**4. Pourquoi CORS pour le navigateur seulement ? Nouvelle page sur le port 8090 ?**
CORS est une regle appliquee par le navigateur : une page chargee depuis une origine
(`http://localhost:8081`) qui appelle une autre origine (`http://localhost:8000`) n'obtient la
reponse que si l'API l'autorise (en-tete `Access-Control-Allow-Origin`, apres la pre-verification
`OPTIONS`). Django appelle l'API depuis le serveur avec `requests`, et une application native sur un
telephone fait ses appels hors navigateur : aucun des deux n'applique CORS. Pour une page sur 8090 :
ajouter `http://localhost:8090` a `ORIGINES_WEB` dans `api/.env`, redemarrer l'API (ou le
conteneur), verifier avec `verifier_cors.py`. On ne modifie jamais l'application, et jamais `"*"`.

**5. localhost dans l'emulateur ; 10.0.2.2 dans Chrome ; kIsWeb ; vrai telephone.**
Dans l'emulateur Android, `localhost` designe l'emulateur lui-meme, pas le poste : l'API n'y est
pas. `10.0.2.2` est l'alias du poste qui n'existe QUE dans l'emulateur : dans Chrome, cette adresse
ne mene nulle part et l'appel attend jusqu'au delai d'attente. `kIsWeb` vaut true dans le
navigateur : `config.dart` choisit alors `localhost`, et `10.0.2.2` seulement sur Android. Sur un
vrai telephone (meme Wi-Fi) : l'adresse IP du poste, ici `http://10.22.216.141:8000` (API lancee
avec `--host 0.0.0.0`, pare-feu ouvert) ; en production : une adresse HTTPS publique.

**6. Pourquoi tester la couche service avant l'ecran ? Cas 5 sans delai ?**
Parce que tous les cas d'erreur sont dans la couche service : on les rejoue en quelques secondes,
de facon repetable et sans interface (200, 422, 401, refus de connexion, serveur muet) et on fixe
les messages que l'ecran affichera ; un bug trouve ensuite est forcement dans l'ecran. Sans delai
d'attente, le cas 5 ne se terminerait jamais (ou au bout du delai systeme, plusieurs minutes) :
l'ecran resterait bloque sur l'indicateur de chargement, bouton desactive, sans message.

**7. Les quatre etats et le bouton desactive.**
Formulaire (saisie), chargement (appel en cours : indicateur), resultat (verdict, probabilite,
version, reference), erreur (message clair). Le bouton est desactive pendant l'appel pour eviter
les doubles envois : deux predictions et deux lignes d'historique pour un seul dossier, des appels
qui consomment la limite de 60/min (429), et des reponses qui arrivent dans le desordre.

**8. Passage a un conteneur sans modifier les applications : pourquoi ?**
Les applications ne connaissent que le contrat (adresse `http://localhost:8000`, route
`/v1/predict`, en-tete `X-API-Key`, champs envoyes et recus). Le conteneur publie le meme port
(`-p 8000:8000`) et recoit la meme cle et les memes origines par `--env-file .env` : vu de
l'exterieur, rien n'a change. La facon de deployer est un detail cache derriere le contrat.

**9. La cle `cle-app-mobile-tp11` : quand reste-t-elle secrete ? Application grand public ?**
Elle reste secrete tant qu'elle ne quitte pas un serveur : cote Django elle est lue dans `.env`, et
le navigateur ne la voit jamais. Ecrite dans une application mobile ou web livree, n'importe qui
peut la lire (decompilation de l'APK, outils du navigateur) : elle identifie l'application, elle ne
la protege pas. Pour le grand public : authentifier l'utilisateur (OAuth2 / OpenID Connect, jetons
JWT a courte duree emis apres connexion), ou faire passer les appels par un serveur intermediaire
(« backend for frontend ») qui garde la vraie cle ; plus limite de debit par utilisateur, HTTPS, et
eventuellement attestation de l'application (Play Integrity / App Attest).

**10. Android refuse le HTTP en clair : que changer avant publication ?**
Cote API : la servir en HTTPS avec un certificat reconnu (reverse proxy Nginx / passerelle, ou
hebergeur avec TLS), sur un nom de domaine. Cote application : remplacer l'adresse par
`https://api.exemple.ma` dans la configuration, et retirer `android:usesCleartextTraffic="true"`
du manifeste (on garde la permission INTERNET) ; la cle ne doit plus etre le seul controle (question 9).
