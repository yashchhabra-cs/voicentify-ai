# pyrefly: ignore [missing-import]
from flask import Flask, request, jsonify
from flask_cors import CORS
from prompt_builder import build_system_prompt, build_user_message
import anthropic
import os
import json
import re
# pyrefly: ignore [missing-import]
from dotenv import load_dotenv

# Load environment variables from .env (e.g. ANTHROPIC_API_KEY) so they're
# available via os.getenv without being hardcoded in source.
load_dotenv()

app = Flask(__name__)

# Enable Cross-Origin Resource Sharing for all routes. This is required because
# the frontend (served from a different origin / port) makes fetch requests to
# this API. Without CORS headers the browser would block those requests.
CORS(app)

# Path to the flat-file store that persists waitlist leads between restarts.
# Stored next to app.py so the location is predictable regardless of the CWD.
LEADS_FILE = os.path.join(os.path.dirname(__file__), "leads.json")

# Instantiate the Anthropic client once at startup. The API key is read from
# the environment so it never appears in code or version control.
client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))


@app.route("/generate", methods=["POST"])
def generate_script():
    """Accept call-script parameters and return a structured JSON script via Claude."""

    # Expect a JSON body; return 400 immediately if the request is empty or
    # cannot be parsed as JSON.
    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400

    # Build the Claude prompt from the submitted form fields.
    # build_system_prompt supplies the persona and output-format instructions;
    # build_user_message injects the per-request business/customer details.
    system_prompt = build_system_prompt()
    user_message = build_user_message(
        data.get("business_name", ""),
        data.get("business_type", ""),
        data.get("customer_name", ""),
        data.get("call_purpose", "")
    )

    # Send the prompt to Claude. max_tokens=1024 is sufficient for a short
    # four-field call script; the system prompt instructs Claude to return
    # raw JSON only, so no post-processing strip is needed beyond json.loads.
    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        system=system_prompt,
        messages=[{"role": "user", "content": user_message}],
    )

    # Claude returns the text in response.content[0].text. Parse it
    # directly as JSON — the prompt guarantees no surrounding markdown or prose.
    raw = response.content[0].text
    script = json.loads(raw)

    # Return the parsed script dict as a JSON HTTP response.
    return jsonify(script)


@app.route("/api/register-lead", methods=["POST"])
def register_lead():
    """Validate and persist a waitlist lead to leads.json."""

    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400

    # Strip whitespace from every field before validation so that strings
    # containing only spaces are treated as empty.
    name = data.get("name", "").strip()
    business_type = data.get("business_type", "").strip()
    email = data.get("email", "").strip()

    # All three fields are mandatory; reject early with a descriptive error
    # rather than silently storing incomplete lead records.
    if not name or not business_type or not email:
        return jsonify({"error": "name, business_type, and email are all required"}), 400

    # Basic email sanity check: requires exactly one @ with non-empty segments
    # on both sides and a dot in the domain portion.
    if not re.match(r"[^@]+@[^@]+\.[^@]+", email):
        return jsonify({"error": "Invalid email address"}), 400

    lead = {"name": name, "business_type": business_type, "email": email}

    # Read the existing leads file, defaulting to an empty list if the file
    # doesn't exist yet or is corrupted. This append-then-rewrite pattern keeps
    # the storage simple; for high-traffic use a proper database instead.
    leads = []
    if os.path.exists(LEADS_FILE):
        with open(LEADS_FILE, "r") as f:
            try:
                leads = json.load(f)
            except json.JSONDecodeError:
                # File exists but is not valid JSON (e.g. truncated write);
                # start fresh rather than crashing.
                leads = []

    leads.append(lead)

    # Overwrite the file with the updated list. indent=2 keeps it human-readable
    # for manual inspection or export.
    with open(LEADS_FILE, "w") as f:
        json.dump(leads, f, indent=2)

    return jsonify({"success": True, "message": "You're on the list! We'll be in touch soon."})


@app.route("/health", methods=["GET"])
def health():
    """Simple liveness check used by monitoring tools and deployment health probes."""
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    # debug=True enables the Werkzeug reloader and detailed error pages;
    # this block only runs when the file is executed directly, not via a
    # production WSGI server (e.g. gunicorn).
    app.run(debug=True, port=5000)
