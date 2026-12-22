import time
import joblib
import pandas as pd
from sklearn.metrics import f1_score

te = pd.read_csv('data/prepare/test.csv')
X = te.drop(columns='fraude')
y = te['fraude']

model = joblib.load('models/model_defi.pkl')

# Echauffement
model.predict(X)

temps = []

for i in range(10):
    debut = time.perf_counter()
    pred = model.predict(X)
    fin = time.perf_counter()
    temps.append((fin - debut) * 1000)

print(f'Latence moyenne : {sum(temps)/len(temps):.2f} ms')
print(f'Latence min : {min(temps):.2f} ms')
print(f'Latence max : {max(temps):.2f} ms')
print(f'F1 : {f1_score(y, pred):.4f}')
