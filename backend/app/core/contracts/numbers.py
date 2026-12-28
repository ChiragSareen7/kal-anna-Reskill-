"""Number parsing for the Contract Parser. Handles the exact shapes the
brief calls out: "60 days", "sixty (60) days", "₹1,850", "Rs. 1,850/-",
"2% per month", "1% per week". Pure regex/lookup - no model, no guessing:
a form that isn't recognised returns None rather than a best-effort parse.
"""

from __future__ import annotations

import re


def parse_number_word(word: str, number_words: dict[str, int]) -> int | None:
    """"sixty" -> 60, "forty-six" -> 46 (compound tens+ones only)."""
    cleaned = word.strip().lower()
    if cleaned in number_words:
        return number_words[cleaned]
    for sep in ("-", " "):
        if sep in cleaned:
            parts = cleaned.split(sep)
            if len(parts) == 2 and parts[0] in number_words and parts[1] in number_words:
                tens, ones = number_words[parts[0]], number_words[parts[1]]
                if tens % 10 == 0 and tens >= 20 and 0 < ones < 10:
                    return tens + ones
    return None


def find_days(text: str, patterns: dict[str, str], number_words: dict[str, int]) -> tuple[int, str] | None:
    """Returns (days, matched_substring) using the most confident pattern
    that matches: a spelled-out number with a parenthetical digit check
    ("sixty (60) days") wins over a bare digit, which wins over a
    spelled-out number with no digit to confirm it."""
    m = re.search(patterns["days_spelled_with_digit"], text, re.IGNORECASE)
    if m:
        word, digit = m.group(1), m.group(2)
        word_value = parse_number_word(word, number_words)
        digit_value = int(digit)
        if word_value is not None and word_value != digit_value:
            return None  # spelled and digit disagree - don't guess which is right
        return digit_value, m.group(0)

    m = re.search(patterns["days_digit"], text, re.IGNORECASE)
    if m:
        return int(m.group(1)), m.group(0)

    m = re.search(patterns["days_spelled_only"], text, re.IGNORECASE)
    if m:
        value = parse_number_word(m.group(1), number_words)
        if value is not None:
            return value, m.group(0)

    return None


def find_money(text: str, patterns: dict[str, str]) -> tuple[float, str] | None:
    """"₹1,850" / "Rs. 1,850/-" / "INR 50,000.50" -> (amount, matched_substring)."""
    m = re.search(patterns["money"], text, re.IGNORECASE)
    if m:
        amount_text = m.group(1).replace(",", "")
        try:
            return float(amount_text), m.group(0).strip()
        except ValueError:
            return None
    return None


def find_percent_period(text: str, patterns: dict[str, str]) -> tuple[float, str, str] | None:
    """"2% per month" -> (2.0, "month", matched_substring)."""
    m = re.search(patterns["percent_period"], text, re.IGNORECASE)
    if m:
        return float(m.group(1)), m.group(2).lower(), m.group(0)
    return None
