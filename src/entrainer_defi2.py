import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier

tr = pd.read_csv('data/prepare/train.csv')

X = tr.drop(columns='fraude')
y = tr['fraude']

model = RandomForestClassifier(
    n_estimators=40,
    max_depth=14,
    random_state=42
)

model.fit(X, y)

joblib.dump(model, 'models/model_defi2.pkl')

print('modele defi2 ecrit dans models/model_defi2.pkl')
