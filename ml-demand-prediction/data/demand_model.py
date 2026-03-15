import pandas as pd
from sklearn.linear_model import LinearRegression
import matplotlib.pyplot as plt

# 🔹 Load your CSV
data = pd.read_csv("product_details.csv")

# Convert Date → Week
data['Date'] = pd.to_datetime(data['Date'], format="%d-%m-%Y")
data['Week'] = data['Date'].dt.isocalendar().week

# 🔹 Choose product you want to search
product_name = input("Enter product name: ")

if product_name not in data['Product Name'].unique():
    print(f"⚠️ Product '{product_name}' not found in dataset!")
else:
    product_data = data[data['Product Name'] == product_name]

    X = product_data[['Week']]
    y = product_data['Stock']

    if len(X) < 2: 
        print(f"⚠️ Not enough data for {product_name}")
    else:
        # Train model
        model = LinearRegression()
        model.fit(X, y)

        # Predict next 5 weeks
        future_weeks = pd.DataFrame({'Week': [max(X['Week']) + i for i in range(1, 6)]})
        future_demand = model.predict(future_weeks)

        print(f"\n📊 Predicted Demand for {product_name}:")
        print(pd.DataFrame({"Week": future_weeks['Week'], "Predicted_Stock": future_demand}))

        # Plot
        plt.scatter(X, y, color='blue', label="Actual Data")
        plt.plot(X, model.predict(X), color='red', label="Model Prediction")
        plt.scatter(future_weeks, future_demand, color='green', label="Future Prediction")
        plt.title(f"Demand Prediction - {product_name}")
        plt.xlabel("Week Number")
        plt.ylabel("Stock")
        plt.legend()
        plt.show()
