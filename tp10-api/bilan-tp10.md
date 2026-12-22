# TP 10 - Bilan

## Mesures (etapes 6 et 7)
| Mesure                          | req/s | mediane  | p95      |
|---------------------------------|-------|----------|----------|
| Modele charge une seule fois    | 29    | 33.4 ms  | 52.8 ms  |
| Modele recharge a chaque appel  | 12    | 83.9 ms  | 105.1 ms |
| 1 processus, 20 clients         | 34    | 566.2 ms | 763.3 ms |
| 2 processus, 20 clients         | 63    | 300.8 ms | 527.8 ms |

Recharger le modele a chaque appel multiplie la mediane par ~2,5. Avec 2 processus, le debit
presque double et la mediane est divisee par ~1,9.

## Securite (etapes 9 a 16)
| Pratique             | Attaque            | Brouillon                                   | Version securisee                              |
|----------------------|--------------------|---------------------------------------------|------------------------------------------------|
| 1 HTTPS              | espion             | cle `admin` et dossier lus en clair         | octets chiffres (TLS), reponse 0.8899 normale  |
| 2 Cle d'API          | dictionnaire       | cle trouvee en 11 essais (`admin`)          | 14 essais, 14 x 401 : echec                    |
| 3 Secrets            | docker history     | cle dans le code ; image mauvaise : `ENV API_KEY=k3y-ex3mple-2026` visible (history + printenv) | `os.environ["API_KEY"]` ; image : aucune cle, fournie par `--env-file` |
| 4 Validation         | entrees piegees    | 3 x 200 absurdes (montant -5000, nuit=7, champ role) + 3 x 500 | 6 x 422 avant le modele                        |
| 5 Limite de debit    | 100 requetes       | 100 x 200 en 1,9 s                          | 60 x 200 + 40 x 429 en 1,3 s                   |
| 6 Erreurs discretes  | montant = abc      | 500 + 5004 caracteres de trace (chemin, ligne, bibliotheques) ; corrige (debug=False) : 21 caracteres | 422 de 151 caracteres, champ fautif indique |
| 7 Sans privileges    | touch dans models/ | `root`, modele_pirate.pkl cree              | `app`, Permission denied                       |
| 8 Journal            | lecture des logs   | `cle=admin donnees={...}` a chaque appel    | id, version, proba, duree ; 14 x 401, 7 x 422, 41 x 429 visibles |
