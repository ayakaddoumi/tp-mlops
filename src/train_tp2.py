import yaml
import pandas as pd
import mlflow
import mlflow.sklearn
import joblib
import os
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import f1_score, accuracy_score

p = yaml.safe_load(open("params.yaml"))["entrainement"]

train = pd.read_csv("data/prepare/train.csv")
test = pd.read_csv("data/prepare/test.csv")

target = "fraude"

X_train = train.drop(columns=[target])
y_train = train[target]
X_test = test.drop(columns=[target])
y_test = test[target]

model = RandomForestClassifier(
    n_estimators=p["n_estimators"],
    max_depth=p["max_depth"],
    random_state=p["random_state"]
)

os.makedirs("models", exist_ok=True)

with mlflow.start_run():
    model.fit(X_train, y_train)

    pred = model.predict(X_test)

    f1 = f1_score(y_test, pred)
    accuracy = accuracy_score(y_test, pred)

    mlflow.log_param("n_estimators", p["n_estimators"])
    mlflow.log_param("max_depth", p["max_depth"])
    mlflow.log_param("random_state", p["random_state"])

    mlflow.log_metric("f1", f1)
    mlflow.log_metric("accuracy", accuracy)

    mlflow.sklearn.log_model(
        model,
        "model",
        skops_trusted_types=["sklearn.tree._tree.Tree"]
    )

    joblib.dump(model, "models/model.pkl")

    print("F1 :", f1)
    print("Accuracy :", accuracy)
    print("Mod?le sauvegard? dans models/model.pkl")
