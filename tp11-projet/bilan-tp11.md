# TP 11 - Bilan
Parcours mobile : React Native (Flutter aussi realise)     Appareil : navigateur (Chrome) ; pas de telephone ni d'emulateur

## Contrat (etape 3)
| Champ envoye | Type    | Bornes              |   | Champ renvoye  | Type    |
|--------------|---------|---------------------|---|----------------|---------|
| montant      | nombre  | 0 < montant <= 1 000 000 | | fraude     | booleen |
| anciennete   | entier  | 0 a 600 (mois)      |   | probabilite    | nombre  |
| freq_24h     | entier  | 0 a 500             |   | version_modele | texte   |
| nuit         | entier  | 0 ou 1              |   | id_requete     | texte   |

Tout champ en plus est refuse (`extra="forbid"`). Codes : 200 succes ; 401 cle absente ou
invalide ; 422 donnees hors contrat ; 429 plus de 60 appels par minute pour une cle.
Adresse du poste (Wi-Fi) : 10.22.216.141 -> `http://10.22.216.141:8000/health` repond 200.

## Flask et Django (etapes 4 a 9)
| Test                       | Flask v1                              | Flask v2                       | Django |
|----------------------------|---------------------------------------|--------------------------------|--------|
| Mme Benali                 | Fraude probable : 0.8899              | Fraude probable : 0.8899       | Fraude probable : 0,8899 - modele 1.0.0, reference 4d5735e3 |
| montant = -5               | Transaction normale : 0.0011 (absurde) | Valeur hors bornes : montant  | refuse par le formulaire : "Assurez-vous que cette valeur est superieure ou egale a 0.01." |
| API arretee                | (sans objet)                          | (sans objet)                   | Service de prediction indisponible, reessayez plus tard. |

## Plan de tests (etape 17) - application React Native dans Chrome, API en conteneur
| # | Test                  | Message attendu                          | Obtenu | Capture |
|---|-----------------------|------------------------------------------|--------|---------|
| 1 | Mme Benali            | verdict, 0.8899, version, reference      | Fraude probable, 0.8899, modele 1.0.0, ref. c03573a0 | rn-conteneur-3-resultat.png |
| 2 | montant = -5          | Donnees saisies invalides.               | Donnees saisies invalides. | t2-moins5-3-resultat.png |
| 3 | mauvaise cle          | Application non autorisee.               | Application non autorisee. | t3-mauvaise-cle-3-resultat.png |
| 4 | conteneur arrete      | Pas de connexion / Service indisponible  | appli : Pas de connexion au service. ; Django : Service de prediction indisponible, reessayez plus tard. | t4-conteneur-arrete-3-resultat.png, django-3-api-arretee-3-resultat.png |
| 5 | API muette            | Le service ne repond pas, reessayez.     | Le service ne repond pas, reessayez. (bouton grise pendant le delai de 8 s) | t5-api-muette-2-chargement.png, t5-api-muette-3-resultat.png |
| 6 | sans CORS (web)       | Pas de connexion au service.             | Pas de connexion au service. ; console : "blocked by CORS policy" ; journal : OPTIONS 400 | t6-sans-cors-3-resultat.png |
| 7 | Django, montant -5    | refuse, aucune ligne dans le journal     | refuse par le formulaire, aucune ligne POST dans `docker logs` | django-2-moins5-3-resultat.png |
| 8 | mode avion (tel.)     | Pas de connexion au service.             | non joue : pas de telephone pendant la seance | - |

Les quatre etats de l'ecran : rn-benali-1-formulaire, rn-benali-2-chargement, rn-benali-3-resultat,
rn-moins5-3-resultat (parcours React Native) et flutter-benali-*, flutter-moins5-3-resultat (parcours Flutter).

## Trace (etape 16)
Reference application : c03573a0    Reference Django : bc966f83    Lignes du journal :
`OPTIONS /v1/predict 200` puis `prediction id=c03573a0 version=1.0.0 proba=0.8899 duree_ms=33.8`
(application web : pre-verification CORS) ; `prediction id=bc966f83 version=1.0.0 proba=0.8899
duree_ms=19.6` sans ligne OPTIONS (Django appelle l'API de serveur a serveur).
La reference Django bc966f83 apparait aussi dans l'administration (django-admin-verifications.png).
