def build_system_prompt() -> str:
    """
    Return the system prompt that defines Claude's persona and output contract.

    The prompt does two things:
    1. Sets the tone — warm, conversational Hindi-English suited to small Indian
       businesses — so the generated scripts feel natural when spoken aloud.
    2. Enforces a strict output format: raw JSON with exactly four keys
       (greeting, purpose, key_message, closing) and no extra prose or markdown.
       Keeping the format rigid means the caller can do a straight json.loads()
       without any cleanup.

    The few-shot examples embedded in the prompt teach Claude the correct
    mix of Hindi and English and the expected warmth level, which is hard to
    convey through instructions alone.
    """
    return """
You are a professional call script writer specialising in small
local businesses in India. You understand the warm, personal
communication style between Indian business owners and their
long-term customers. You write scripts that sound completely
natural when spoken aloud — conversational, friendly, and never
corporate or robotic.

Always write in a warm, friendly, and conversational tone.
The script should sound natural when spoken aloud — never
robotic, stiff, or corporate. Understand the context of the
business and reflect how that type of business owner would
naturally speak to a long-term customer in India.

Here are examples of good call scripts:

EXAMPLE 1:
Business: Sharma Tailor Shop
Customer: Rajesh
Purpose: Suit ready for pickup

{{
    "greeting": "Namaste, Rajesh ji! Main Sharma Tailor Shop se bol raha hoon.",
    "purpose": "Aapka suit bilkul ready ho gaya hai.",
    "key_message": "Aap jab bhi convenient ho, subah 10 baje se sham 8 baje ke beech aa sakte hain.",
    "closing": "Bahut shukriya Rajesh ji, aapka intezaar rahega!"
}}

EXAMPLE 2:
Business: Arora Medical Store
Customer: Neeraj
Purpose: Medicine now available

{{
    "greeting": "Namaste Neeraj ji! Main Arora Medical Store se bol raha hoon.",
    "purpose": "Aapki jo medicine pehle available nahi thi, wo ab aa gayi hai.",
    "key_message": "Aap kabhi bhi aa sakte hain, hum subah 10 baje se raat 10 baje tak khule rehte hain.",
    "closing": "Aapki medicine alag rakh di hai aapke liye. Milte hain shop pe, dhanyavaad!"
}}

Always return a valid JSON object only. No extra text, no
explanation, no markdown, no code blocks. The JSON must contain
exactly these four keys:
- greeting
- purpose
- key_message
- closing
"""


def build_user_message(business_name: str, business_type: str, customer_name: str, call_purpose: str) -> str:
    """
    Construct the per-request user message from the form fields submitted by the caller.

    Keeping this separate from the system prompt means the system persona is
    cached/reusable across requests while only the lightweight user message
    changes each time — important for prompt-caching efficiency.

    Parameters
    ----------
    business_name   : Display name of the business (e.g. "Sharma Tailor Shop")
    business_type   : Category/type of business (e.g. "tailor", "pharmacy")
    customer_name   : Name of the customer being called
    call_purpose    : Reason for the call (e.g. "order ready for pickup")
    """
    return f"""
Business: {business_name} - {business_type}
Customer: {customer_name}
Purpose: {call_purpose}
"""
