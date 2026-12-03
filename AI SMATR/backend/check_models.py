import os
from dotenv import load_dotenv
from openai import OpenAI


# Load API key
load_dotenv("key.env")

api_key = os.getenv("OPENAI_API_KEY")

if not api_key:
    print("API key not found!")
    exit()


# Create client
client = OpenAI(api_key=api_key)


# Get available models
try:
    models = client.models.list()

    print("\nModels available for your API key:\n")

    for model in models.data:
        print(model.id)

except Exception as e:
    print("Error:", e)