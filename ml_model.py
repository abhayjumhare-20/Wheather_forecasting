import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import accuracy_score
import joblib

# Load the data
df = pd.read_csv('weather.csv')

# Preprocess data
# Encode WindGustDir
le = LabelEncoder()
df['WindGustDir'] = le.fit_transform(df['WindGustDir'].astype(str))

# Features and target
features = ['MinTemp', 'MaxTemp', 'WindGustDir', 'WindGustSpeed', 'Humidity', 'Pressure', 'Temp']
X = df[features]
y = df['RainTomorrow']

# Split data
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Train model
model = RandomForestClassifier(n_estimators=100, random_state=42)
model.fit(X_train, y_train)

# Evaluate
y_pred = model.predict(X_test)
accuracy = accuracy_score(y_test, y_pred)
print(f'Model Accuracy: {accuracy:.2f}')

# Save model and encoder
joblib.dump(model, 'rain_model.pkl')
joblib.dump(le, 'wind_dir_encoder.pkl')

print('Model and encoder saved.')
