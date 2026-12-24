import secrets
import string
from .wordlist import EFF_WORDS

AMBIGUOUS_CHARS = set("0OIl1")
SYMBOLS = "!@#$%^&*()-_=+[]{}|;:,.<>?"


def generate_password(
    length: int = 16,
    use_upper: bool = True,
    use_lower: bool = True,
    use_digits: bool = True,
    use_symbols: bool = True,
    exclude_ambiguous: bool = False,
) -> tuple[str, int]:
    if length < 6 or length > 128:
        raise ValueError("Password length must be between 6 and 128 characters.")

    pools = []
    if use_upper:
        pools.append(string.ascii_uppercase)
    if use_lower:
        pools.append(string.ascii_lowercase)
    if use_digits:
        pools.append(string.digits)
    if use_symbols:
        pools.append(SYMBOLS)

    if not pools:
        raise ValueError("At least one character set must be selected.")

    if exclude_ambiguous:
        pools = ["".join(ch for ch in pool if ch not in AMBIGUOUS_CHARS) for pool in pools]
        pools = [pool for pool in pools if pool]
        if not pools:
            raise ValueError("No valid characters left after excluding ambiguous characters.")

    password_chars = [secrets.choice(pool) for pool in pools]
    combined_pool = "".join(pools)

    remaining = max(0, length - len(password_chars))
    password_chars.extend(secrets.choice(combined_pool) for _ in range(remaining))

    for i in range(len(password_chars) - 1, 0, -1):
        j = secrets.randbelow(i + 1)
        password_chars[i], password_chars[j] = password_chars[j], password_chars[i]

    return "".join(password_chars[:length]), len(combined_pool)


def generate_passphrase(
    word_count: int = 5,
    separator: str = "-",
    capitalize: bool = True,
    include_number: bool = True,
) -> tuple[str, int]:
    if word_count < 3 or word_count > 12:
        raise ValueError("Word count must be between 3 and 12.")

    chosen_words = [secrets.choice(EFF_WORDS) for _ in range(word_count)]
    if capitalize:
        chosen_words = [word.capitalize() for word in chosen_words]

    if include_number:
        idx = secrets.randbelow(len(chosen_words))
        chosen_words[idx] = f"{chosen_words[idx]}{secrets.randbelow(90) + 10}"

    return separator.join(chosen_words), len(EFF_WORDS)
