import os
import time
import joblib
import pandas as pd
from sklearn.metrics import f1_score

te = pd.read_csv('data/prepare/test.csv')
X, y = te.drop(columns='fraude'), te['fraude']

model = joblib.load('models/model.pkl')

# Mesure du temps d'inf?rence
debut = time.perf_counter()
pred = model.predict(X)
fin = time.perf_counter()

latence_ms = (fin - debut) * 1000
taille_mo = os.path.getsize('models/model.pkl') / (1024 * 1024)
f1 = f1_score(y, pred)

print(f'Taille modele : {taille_mo:.2f} Mo')
print(f'Latence : {latence_ms:.2f} ms')
print(f'F1 : {f1:.4f}')
