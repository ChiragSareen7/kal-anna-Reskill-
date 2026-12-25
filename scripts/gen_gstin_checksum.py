"""Generates syntactically valid, entirely fictional GSTINs for demo seed
data. A GSTIN is 2-digit state code + 10-char PAN-like body + 1 entity code +
'Z' + 1 check digit. The check digit uses the standard GSTIN modulus-36
algorithm (same family as the PAN check digit) - this is a public, documented
algorithm, not a secret, and no real company's GSTIN is ever used as input.

Usage: python scripts/gen_gstin_checksum.py <name> [<name> ...]
       python scripts/gen_gstin_checksum.py --check <14-char-gstin-body>
"""

from __future__ import annotations

import hashlib
import sys

CODE_POINT_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
MOD = len(CODE_POINT_CHARS)
STATE_CODE_UP = "09"
ENTITY_CODE_DEFAULT = "1Z"


def checksum_char(gstin_14: str) -> str:
    """gstin_14 is the GSTIN without its final check digit (14 characters)."""
    if len(gstin_14) != 14:
        raise ValueError("expected a 14-character GSTIN body")
    factor = 2
    total = 0
    for ch in reversed(gstin_14):
        code_point = CODE_POINT_CHARS.index(ch)
        digit = factor * code_point
        digit = digit // MOD + digit % MOD
        total += digit
        factor = 1 if factor == 2 else 2
    check_code_point = (MOD - (total % MOD)) % MOD
    return CODE_POINT_CHARS[check_code_point]


def with_checksum(gstin_14: str) -> str:
    return gstin_14 + checksum_char(gstin_14)


def fictional_pan_body(seed_name: str) -> str:
    """Deterministic 10-char PAN-like body from a name, so re-running the
    generator for the same fictional entity always gives the same GSTIN.
    Shaped like a real PAN (5 letters, 4 digits, 1 letter) but not validated
    against any PAN checksum rule - it only needs to look plausible."""
    digest = hashlib.sha256(seed_name.encode("utf-8")).hexdigest().upper()
    letters = "".join(ch for ch in digest if ch.isalpha())
    digits = "".join(ch for ch in digest if ch.isdigit())
    five_letters = (letters + "ABCDE")[:5]
    four_digits = (digits + "0000")[:4]
    last_letter = (letters[5:] + "X")[0]
    return f"{five_letters}{four_digits}{last_letter}"


def generate_gstin(seed_name: str, state_code: str = STATE_CODE_UP) -> str:
    body = state_code + fictional_pan_body(seed_name) + ENTITY_CODE_DEFAULT
    return with_checksum(body)


def main(argv: list[str]) -> None:
    if argv and argv[0] == "--check":
        body = argv[1]
        print(with_checksum(body))
        return
    for name in argv:
        print(f"{name}: {generate_gstin(name)}")


if __name__ == "__main__":
    main(sys.argv[1:])
