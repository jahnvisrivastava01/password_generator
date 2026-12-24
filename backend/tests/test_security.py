from app.generator import generate_password, generate_passphrase, AMBIGUOUS_CHARS
from app.analyzer import calculate_shannon_entropy, audit_password_strength


def test_password_generation_constraints():
    pwd, _ = generate_password(
        length=24,
        use_upper=True,
        use_lower=True,
        use_digits=True,
        use_symbols=True,
        exclude_ambiguous=True,
    )
    assert len(pwd) == 24
    assert not any(ch in AMBIGUOUS_CHARS for ch in pwd)


def test_passphrase_generation():
    phrase, _ = generate_passphrase(word_count=5, separator="-", capitalize=True, include_number=True)
    parts = phrase.split("-")
    assert len(parts) == 5
    assert any(ch.isdigit() for ch in phrase)


def test_entropy_and_zxcvbn():
    weak_audit = audit_password_strength("password123")
    strong_audit = audit_password_strength("9#vK!2mQ$8pL@4xR&7zW")
    assert weak_audit["score"] <= 1
    assert strong_audit["score"] == 4
    assert calculate_shannon_entropy("9#vK!2mQ$8pL@4xR&7zW") > 100
