import joblib
import pandas as pd
import numpy as np
from sklearn.metrics import confusion_matrix

te = pd.read_csv('data/prepare/test.csv')
X = te.drop(columns='fraude')
y = te['fraude']

model = joblib.load('models/model.pkl')

proba = model.predict_proba(X)[:, 1]

C_FN = 1000
C_FP = 50

resultats = []

for seuil in np.arange(0.05, 0.951, 0.01):
    pred = (proba >= seuil).astype(int)

    tn, fp, fn, tp = confusion_matrix(y, pred).ravel()

    cout = fn * C_FN + fp * C_FP

    resultats.append({
        'seuil': round(seuil, 2),
        'FN': fn,
        'FP': fp,
        'cout': cout
    })

meilleur = min(resultats, key=lambda x: x['cout'])

# R?f?rence avec seuil 0.50
pred_50 = (proba >= 0.50).astype(int)
tn, fp, fn, tp = confusion_matrix(y, pred_50).ravel()
cout_50 = fn * C_FN + fp * C_FP

economie = cout_50 - meilleur['cout']

print('--- Seuil de reference 0.50 ---')
print(f'FN : {fn}')
print(f'FP : {fp}')
print(f'Cout : {cout_50} MAD')

print('\n--- Seuil optimal ---')
print(f"Seuil : {meilleur['seuil']}")
print(f"FN : {meilleur['FN']}")
print(f"FP : {meilleur['FP']}")
print(f"Cout : {meilleur['cout']} MAD")
print(f'Economie : {economie} MAD')
