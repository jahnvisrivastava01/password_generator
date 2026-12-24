import hashlib
import httpx

HIBP_RANGE_URL = "https://api.pwnedpasswords.com/range/"


async def check_pwned_k_anonymity(password: str) -> dict:
    if not password:
        return {"checked": False, "breached": False, "count": 0, "error": None}

    sha1_hash = hashlib.sha1(password.encode("utf-8")).hexdigest().upper()
    prefix, suffix = sha1_hash[:5], sha1_hash[5:]

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(
                f"{HIBP_RANGE_URL}{prefix}",
                headers={"Add-Padding": "true"},
            )
            response.raise_for_status()

        for line in response.text.splitlines():
            parts = line.split(":")
            if len(parts) == 2 and parts[0].strip() == suffix:
                count = int(parts[1].strip())
                return {
                    "checked": True,
                    "breached": count > 0,
                    "count": count,
                    "prefix_sent": prefix,
                    "error": None,
                }

        return {
            "checked": True,
            "breached": False,
            "count": 0,
            "prefix_sent": prefix,
            "error": None,
        }
    except Exception as exc:
        return {
            "checked": False,
            "breached": False,
            "count": 0,
            "prefix_sent": prefix,
            "error": f"Breach lookup unavailable: {str(exc)}",
        }
