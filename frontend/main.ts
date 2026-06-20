// Base URLs for the Flask backend endpoints.
// Using localhost here means this build targets local development; swap these
// for the deployed API origin before shipping to production.
const API_URL = "http://localhost:5000/generate"
const LEAD_URL = "http://localhost:5000/api/register-lead"

// --- DOM element references -------------------------------------------------
// Casting with `as` tells TypeScript the exact element type so we get
// type-safe property access (e.g. .disabled on a button) without null checks
// throughout the rest of the file.

const form = document.getElementById("scriptForm") as HTMLFormElement
const output = document.getElementById("output") as HTMLDivElement
const loader = document.getElementById("loader") as HTMLDivElement
const errorMsg = document.getElementById("errorMsg") as HTMLDivElement
const generateBtn = document.getElementById("generateBtn") as HTMLButtonElement
const copyBtn = document.getElementById("copyBtn") as HTMLButtonElement

// Waitlist / lead-capture form elements
const waitlistForm = document.getElementById("waitlistForm") as HTMLFormElement
const waitlistBtn = document.getElementById("waitlistBtn") as HTMLButtonElement
const waitlistSuccess = document.getElementById("waitlistSuccess") as HTMLDivElement
const waitlistError = document.getElementById("waitlistError") as HTMLDivElement
const waitlistLoader = document.getElementById("waitlistLoader") as HTMLDivElement

// --- TypeScript interfaces ---------------------------------------------------
// These mirror the JSON shapes expected/returned by the backend so that the
// compiler catches any field-name mismatches at build time rather than at runtime.

// Fields collected from the script-generation form and POSTed to /generate.
interface ScriptPayload {
  business_name: string
  business_type: string
  customer_name: string
  call_purpose: string
}

// The four-field JSON object returned by Claude via /generate.
interface ScriptResponse {
  greeting: string
  purpose: string
  key_message: string
  closing: string
}

// Fields collected from the waitlist form and POSTed to /api/register-lead.
interface LeadPayload {
  name: string
  business_type: string
  email: string
}

// --- Utility helpers --------------------------------------------------------

// Toggle visibility by adding/removing a CSS "hidden" class rather than
// manipulating inline styles, keeping presentation concerns in the stylesheet.
function show(el: HTMLElement): void {
  el.classList.remove("hidden")
}

function hide(el: HTMLElement): void {
  el.classList.add("hidden")
}

// Read and trim all script-generation form fields in one place so the submit
// handler stays clean and the field IDs are defined in a single location.
function collectScriptData(): ScriptPayload {
  return {
    business_name: (document.getElementById("business_name") as HTMLInputElement).value.trim(),
    business_type: (document.getElementById("business_type") as HTMLInputElement).value.trim(),
    customer_name: (document.getElementById("customer_name") as HTMLInputElement).value.trim(),
    call_purpose: (document.getElementById("call_purpose") as HTMLTextAreaElement).value.trim(),
  }
}

// Write each field of the API response into the corresponding output paragraph.
// Called after a successful /generate response; keeps display logic isolated
// from the fetch/error-handling code in the event listener.
function displayScript(script: ScriptResponse): void {
  (document.getElementById("greeting") as HTMLParagraphElement).textContent = script.greeting;
  (document.getElementById("purpose") as HTMLParagraphElement).textContent = script.purpose;
  (document.getElementById("key_message") as HTMLParagraphElement).textContent = script.key_message;
  (document.getElementById("closing") as HTMLParagraphElement).textContent = script.closing;
}

// --- Script-generation form handler -----------------------------------------

form.addEventListener("submit", async (e: Event) => {
  // Prevent the browser's default full-page form submission; we handle it via fetch.
  e.preventDefault()

  const payload = collectScriptData()

  // Reset UI to a clean loading state before the request begins:
  // hide any previous output/errors, show the spinner, disable the button
  // so the user can't fire duplicate requests while one is in-flight.
  hide(output)
  hide(errorMsg)
  show(loader)
  generateBtn.disabled = true

  try {
    // POST the form data as JSON. The Content-Type header is required so Flask
    // parses the body with request.json instead of treating it as form data.
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })

    // fetch() only rejects on network failure; a 4xx/5xx is still a resolved
    // promise. Check response.ok to surface API-level errors to the user.
    if (!response.ok) {
      const err = await response.json()
      throw new Error(err.error || "Failed to generate script.")
    }

    const data: ScriptResponse = await response.json()
    displayScript(data)
    show(output)

  } catch (err: unknown) {
    // Surface the error message if available; fall back to a generic string
    // for non-Error exceptions (e.g. network failures that throw strings).
    errorMsg.textContent = err instanceof Error ? err.message : "An unexpected error occurred."
    show(errorMsg)

  } finally {
    // Always hide the spinner and re-enable the button, even if the request
    // failed — the `finally` block runs regardless of try/catch outcome.
    hide(loader)
    generateBtn.disabled = false
  }
})

// --- Copy-to-clipboard handler ----------------------------------------------

copyBtn.addEventListener("click", () => {
  // Gather the displayed script text from each output paragraph.
  // The nullish coalescing (??) guards against the unlikely case where
  // textContent is null (e.g. element removed from DOM).
  const greeting = (document.getElementById("greeting") as HTMLParagraphElement).textContent ?? ""
  const purpose = (document.getElementById("purpose") as HTMLParagraphElement).textContent ?? ""
  const key_message = (document.getElementById("key_message") as HTMLParagraphElement).textContent ?? ""
  const closing = (document.getElementById("closing") as HTMLParagraphElement).textContent ?? ""

  // Assemble all four sections into a single labelled string that makes sense
  // when pasted into a notes app or messaging tool.
  const fullScript = `Greeting: ${greeting}\n\nPurpose: ${purpose}\n\nKey Message: ${key_message}\n\nClosing: ${closing}`

  // navigator.clipboard.writeText is async; on success we give brief visual
  // feedback by changing the button label, then reset it after 2 seconds.
  navigator.clipboard.writeText(fullScript).then(() => {
    copyBtn.textContent = "Copied!"
    setTimeout(() => { copyBtn.textContent = "Copy to Clipboard" }, 2000)
  })
})

// ── Waitlist form ────────────────────────────────────────────────────────────

waitlistForm.addEventListener("submit", async (e: Event) => {
  e.preventDefault()

  // Collect and trim all three lead fields inline (small form, no helper needed).
  const payload: LeadPayload = {
    name: (document.getElementById("lead_name") as HTMLInputElement).value.trim(),
    business_type: (document.getElementById("lead_business_type") as HTMLInputElement).value.trim(),
    email: (document.getElementById("lead_email") as HTMLInputElement).value.trim(),
  }

  // Clear any previous success/error banners before starting the new request.
  hide(waitlistSuccess)
  hide(waitlistError)
  show(waitlistLoader)
  waitlistBtn.disabled = true

  try {
    const response = await fetch(LEAD_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })

    // Always parse the body first — even error responses include a JSON
    // `error` field we want to display to the user.
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong. Please try again.")
    }

    // Show the server's success message (e.g. "You're on the list!") and
    // clear the form so the user doesn't accidentally re-submit.
    waitlistSuccess.textContent = data.message
    show(waitlistSuccess)
    waitlistForm.reset()

  } catch (err: unknown) {
    waitlistError.textContent = err instanceof Error ? err.message : "An unexpected error occurred."
    show(waitlistError)
    // Re-enable the button on error so the user can correct their input and
    // try again. On success we intentionally leave it disabled (form was reset).
    waitlistBtn.disabled = false

  } finally {
    hide(waitlistLoader)
  }
})
