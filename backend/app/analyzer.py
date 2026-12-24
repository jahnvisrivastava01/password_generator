import math
import string
from zxcvbn import zxcvbn


def calculate_shannon_entropy(password: str) -> float:
    if not password:
        return 0.0

    pool_size = 0
    if any(c in string.ascii_lowercase for c in password):
        pool_size += 26
    if any(c in string.ascii_uppercase for c in password):
        pool_size += 26
    if any(c in string.digits for c in password):
        pool_size += 10
    if any(c in string.punctuation for c in password):
        pool_size += 32

    if pool_size == 0:
        pool_size = 26

    entropy = len(password) * math.log2(pool_size)
    return round(entropy, 1)


def audit_password_strength(password: str) -> dict:
    if not password:
        return {
            "score": 0,
            "label": "Empty",
            "entropy_bits": 0.0,
            "crack_time_offline": "Instant",
            "crack_time_online": "Instant",
            "warning": "Enter or generate a password to audit.",
            "suggestions": [],
        }

    entropy_bits = calculate_shannon_entropy(password)
    analysis = zxcvbn(password)
    score = analysis["score"]

    labels = {
        0: "Very Weak",
        1: "Weak",
        2: "Fair",
        3: "Strong",
        4: "Cryptographically Strong",
    }

    crack_times = analysis.get("crack_times_display", {})
    feedback = analysis.get("feedback", {})

    return {
        "score": score,
        "label": labels.get(score, "Unknown"),
        "entropy_bits": entropy_bits,
        "crack_time_offline": crack_times.get("offline_slow_hashing_1e4_per_second", "Unknown"),
        "crack_time_online": crack_times.get("online_no_throttling_10_per_second", "Unknown"),
        "warning": feedback.get("warning") or "",
        "suggestions": feedback.get("suggestions") or [],
    }
