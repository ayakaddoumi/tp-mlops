# TP 11 - Projet fraude : modele + API REST + applications web et mobile

## API (dossier api/, port 8000)
    cd api
    uvicorn api.main:app --host 0.0.0.0 --port 8000 --env-file .env
ou dans un conteneur :
    docker build -t fraude-api:tp11 api
    docker run -d --name fraude-tp11 -p 8000:8000 --env-file api/.env fraude-api:tp11
Le fichier api/.env (non commite) contient API_KEY et ORIGINES_WEB : les pages web
autorisees a appeler l'API, separees par des virgules (8081 Expo, 8082 Flutter web).
Apres toute modification de .env : redemarrer l'API. Verification : python verifier_cors.py
Contenu attendu de api/.env :
    API_KEY=cle-app-mobile-tp11
    ORIGINES_WEB=http://localhost:8081,http://localhost:8082

## Applications web (depuis ce dossier)
    Flask  (modele dans le site) : flask --app web_flask/app run --port 5000
    Django (appelle l'API)       : cd web_django ; python manage.py migrate
                                   python manage.py runserver 8080
    Historique Django            : http://localhost:8080/admin/ (python manage.py createsuperuser)

## Application mobile
Parcours choisi : React Native : app_mobile/  (le parcours Flutter, app_fraude/, est aussi fourni et teste)
Adresse et cle de l'API : lib/config.dart ou src/config.js
    Flutter      : cd app_fraude ; flutter run -d chrome --web-port 8082   (ou flutter run)
    React Native : cd app_mobile ; npm install ; npm run web   (port 8081, ou npx expo start + Expo Go)
Essai de la couche service sans ecran (API sur 8000, serveur muet sur 8998 : python muet.py) :
    Flutter      : cd app_fraude ; dart run bin/essai.dart
    React Native : cd app_mobile ; node --no-warnings essai.mjs

## Contrat
POST /v1/predict, en-tete X-API-Key
envoi   : {montant, anciennete, freq_24h, nuit}
reponse : {fraude, probabilite, version_modele, id_requete}
Test : Mme Benali (1800, 30, 4, 1) -> probabilite 0.8899

## Ports
8000 API   5000 Flask   8080 Django   8081 Expo web   8082 Flutter web   8998 serveur muet

## Resultats du TP
resultats/ : sorties de chaque etape (etapeNN-*.txt) et captures d'ecran (resultats/captures).
Les scripts resultats/*.py et resultats/*.mjs ne font pas partie de l'application : ils ont
servi a remplir les formulaires et a prendre les captures dans Chrome sans fenetre.
