import pandas as pd
import sys

df = pd.read_csv('data/transactions.csv')

erreurs = []

# Colonnes obligatoires
colonnes_requises = [
    'montant',
    'anciennete',
    'nuit',
    'freq_24h',
    'fraude'
]

for col in colonnes_requises:
    if col not in df.columns:
        erreurs.append(f"colonne manquante : {col}")

# montant doit etre >= 0
if 'montant' in df.columns:
    if (df['montant'] < 0).any():
        erreurs.append('montant doit etre >= 0')

# valeurs manquantes
if df.isnull().any().any():
    erreurs.append('valeurs manquantes detectees')

# nuit doit ?tre 0 ou 1
if 'nuit' in df.columns:
    if not df['nuit'].isin([0, 1]).all():
        erreurs.append('nuit doit contenir uniquement 0 ou 1')

# freq_24h doit ?tre >= 1
if 'freq_24h' in df.columns:
    if (df['freq_24h'] < 1).any():
        erreurs.append('freq_24h doit etre >= 1')

# taux de fraude entre 1% et 50%
if 'fraude' in df.columns:
    taux_fraude = df['fraude'].mean()
    if not 0.01 <= taux_fraude <= 0.50:
        erreurs.append(
            f'taux de fraude hors limites : {taux_fraude:.2%}'
        )

if erreurs:
    print('VALIDATION REFUSEE')
    for erreur in erreurs:
        print('-', erreur)
    sys.exit(1)

print('VALIDATION OK')
