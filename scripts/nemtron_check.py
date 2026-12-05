#!/usr/bin/env python3
"""
Bharat Darshan - Nemtron check (diagnostic)
==========================================
Chhota manual test: 6 real India places ke liye Nemtron se poochho -
tourist place hai ya nahi, kya category, kaunsa district, aur (jahan
photo/coords nahi) approximate lat/lon.

Sirf NVIDIA_API_KEY env se padhta hai, key kabhi print nahi hoti.

Usage:
  python scripts/nemtron_check.py
"""

from __future__ import annotations

import json
import os
import sys
import urllib.request

BASE = "https://integrate.api.nvidia.com/v1/chat/completions"
MODEL = "nvidia/nemotron-3-ultra-550b-a55b"

# 6 test places - turant verify ho jaayein: 4 asli, 2 junk.
CASES = [
    ("Kashi Vishwanath Temple", "Varanasi", "Uttar Pradesh"),
    ("Lodh Falls", "Latehar", "Jharkhand"),
    ("Taptapani Hot Spring", "Gajapati", "Odisha"),
    ("Chitrakote Falls", "Bastar", "Chhattisgarh"),
    ("LIC Building, Visakhapatnam", "Visakhapatnam", "Andhra Pradesh"),
    ("Petroglyph", "Lepa Rada", "Arunachal Pradesh"),
]

SYSTEM = (
    "You are a precise tourism data verifier for India. "
    "Reply ONLY with compact JSON, no markdown. Never invent facts."
)


def ask(prompt: str, key: str, max_tokens: int = 500) -> dict:
    body = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.1,
        "top_p": 0.9,
        "max_tokens": max_tokens,
        "stream": False,
        "chat_template_kwargs": {"enable_thinking": False},
    }
    req = urllib.request.Request(
        BASE,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Authorization": "Bearer " + key,
            "User-Agent": "BharatDarshanBot/1.0",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = json.loads(resp.read().decode("utf-8", "replace"))
    text = data["choices"][0]["message"]["content"].strip()
    text = text.removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    start, end = text.find("{"), text.rfind("}")
    if start >= 0 and end > start:
        text = text[start:end + 1]
    return json.loads(text)


def main() -> int:
    key = (os.environ.get("NVIDIA_API_KEY") or "").strip()
    if not key:
        print("! NVIDIA_API_KEY missing - repo secret add karein.")
        return 1
    print(f"nemtron: {MODEL}\n")
    failures = 0
    for name, district, state in CASES:
        prompt = (
            f"Place: {name}\nDistrict: {district}\nState: {state}\n\n"
            "Answer:\n"
            "1. is_place: true only for a specific, visitable tourist place "
            "(temple, fort, museum, waterfall, cave, lake, hot spring, wildlife). "
            "false for offices/banks/insurance buildings, hospitals, colleges, "
            "plants/factories, colonies, grounds, or generic Wikipedia topics "
            "that are not a specific place.\n"
            "2. category: Temple, Fort, Palace, Museum, Lake, Waterfall, Cave, "
            "Wildlife, Garden, Nature, Stepwell, Dargah, Monument, Hill Station, Hot Spring.\n"
            "3. district: its true district in this state (empty if unsure).\n"
            "4. coords: if this place has no well-known map entry, give your best "
            "approximate lat/lon; otherwise null.\n\n"
            'Reply JSON only: {"is_place":true,"category":"Temple",'
            '"district":"...","lat":null,"lon":null}'
        )
        try:
            out = ask(prompt, key)
        except urllib.error.HTTPError as exc:
            print(f"  {name}: HTTP {exc.code} - key/model issue")
            failures += 1
            continue
        except Exception as exc:
            print(f"  {name}: {type(exc).__name__}")
            failures += 1
            continue
        verdict = "PLACE " if out.get("is_place") else "REJECT"
        coords = ""
        if out.get("lat") is not None and out.get("lon") is not None:
            coords = f" @ {out['lat']}, {out['lon']}"
        print(f"  {verdict} {name:32s} -> {str(out.get('category') or '-'):11s} "
              f"| district={out.get('district') or '-'}{coords}")
    print(f"\n{len(CASES) - failures}/{len(CASES)} answered")
    return 0 if failures == 0 else 2


if __name__ == "__main__":
    sys.exit(main())
