# Fiche modele - detection-fraude (Random Forest du dépôt)
## Usage prevu
Signaler une transaction pour verification humaine. Le client recoit une raison et un contrefactuel.
## Usages exclus
Blocage definitif sans revue humaine (loi 09-08, art. 11). Octroi de credit.
## Donnees
transactions.csv, 5 000 lignes, 11,4 % de fraudes, version DVC du TP 4.
## Performances (test, 1 250 transactions)
F1 0.8593 - precision 0.8760 - rappel 0.8433 (mesures locales, jeu de test actuel).
## Explicabilite
SHAP (TreeExplainer) par décision ; graphiques globaux calculés. Le journal MLflow sera créé quand le serveur local sera disponible.
Variables les plus influentes : montant, puis anciennete, nuit, freq_24h.
## Equite (groupe A/B fictif du TP)
Fausses alertes : A 1,08 % ; B 2,13 %. Variable proxy identifiee : anciennete.
## Alternatives interpretables mesurees
Logistique + log(montant) : F1 0.8593. EBM : F1 0.8538.
## Limites connues
Les performances sont mesurées sur un jeu de transactions de démonstration et ne préjugent pas des performances sur des transactions réelles. Le groupe A/B de l'exercice est fictif ; l'écart de fausses alertes observé impose une évaluation sur des données représentatives avant tout déploiement. L'ancienneté peut agir comme variable proxy. Les probabilités n'ont pas fait l'objet d'une calibration dédiée et le modèle peut se dégrader en cas de dérive des données. Toute alerte doit être revue par une personne.
## Revue
Auteurs : équipe projet - revue prévue dans 6 mois.
