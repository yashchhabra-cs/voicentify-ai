# Voicentify.ai

AI-Powered Voice Agent Platform for Small Businesses — generate professional call scripts instantly and capture early-access leads.

## Overview

Voicentify.ai is a single-page web application that demonstrates an AI Voice Agent product concept. It allows small business owners to:

1. Generate a customised, ready-to-use call script using AI (Claude API)
2. Register their interest for early access via a waitlist form

## Tech Stack

- **Frontend:** HTML5, CSS3, TypeScript
- **Backend:** Python 3, Flask
- **AI:** Anthropic Claude API
- **Storage:** JSON file (leads.json)

## Project Structure

call-script-generator/
├── frontend/
│   ├── index.html
│   ├── main.ts
│   ├── main.js        (compiled output)
│   └── style.css
├── backend/
│   ├── app.py
│   ├── prompt_builder.py
│   └── leads.json     (created automatically)
├── tsconfig.json
├── requirements.txt
└── README.md

## Prerequisites

- Python 3.10 or higher
- Node.js (for TypeScript compilation)
- An Anthropic API key (https://console.anthropic.com)

## Installation & Setup

### 1. Clone the repository

git clone <your-repo-url>
cd call-script-generator

### 2. Backend setup

cd backend
python3 -m venv ../venv
source ../venv/bin/activate   # On Windows: ../venv/Scripts/activate
pip install -r ../requirements.txt

Create a .env file inside the backend folder with your Claude API key:

ANTHROPIC_API_KEY=your_api_key_here

### 3. Frontend setup

No build step is required — `frontend/main.js` is included in the repository so the app works immediately after cloning.

If you want to modify `main.ts` and recompile, install the TypeScript compiler and run it from the project root:

npm install
npx tsc

## Running the Application

You need two terminals running at the same time.

**Terminal 1 — start the backend:**

cd backend
source ../venv/bin/activate   # On Windows: ../venv\Scripts\activate
python app.py

The backend will run on http://localhost:5000.

**Terminal 2 — start the frontend:**

cd frontend
python3 -m http.server 8000

Open your browser and go to:

http://localhost:8000

Note: Opening index.html directly as a file (double-clicking it) will not work, as browsers block fetch requests from file:// pages for security reasons. The frontend must be served via a local web server as shown above.
