#!/usr/bin/env python3
"""
Nemtron - "Petroglyph" deep probe
================================
Ek hi cheez confirm karni hai: Petroglyph ek *specific place* hai ya
generic Wikipedia topic? Aur agar model ke kisi earlier run ne coords
diye the (28.15, 94.55), wo kahan se aaye?

Chalane ke liye: NVIDIA_API_KEY secret (Actions) ya local env.
Key kabhi print nahi hoti.
"""

from __future__ import annotations

import json
import os
import sys
import urllib.request

BASE = "https://integrate.api.nvidia.com/v1/chat/completions"
MODEL = "nvidia/nemotron-3-ultra-550b-a55b"

SYSTEM = (
    "You are a strict tourism data verifier for India. "
    "Reply ONLY with compact JSON. Never guess coordinates for generic terms."
)

QUESTIONS = [
    (
        "A. Is 'Petroglyph' a specific place?",
        "Is the word 'Petroglyph' the name of one specific, visitable tourist place "
        "in India, or is it a generic term/topic (rock art in general)? "
        "If it is generic, say specific=false. If there are many petroglyph sites, "
        "say which real named ones exist in India."
    ),
    (
        "B. Which are real named petroglyph sites?",
        "List up to 6 real *named* petroglyph / rock-art sites in India that a tourist "
        "could visit (proper place names with district and state). "
        "If there are none with well-known names, return an empty list."
    ),
    (
        "C. What is at 28.15, 94.55?",
        "What location has latitude 28.15, longitude 94.55? Give country, state, "
        "district and any known landmark. If uncertain say so."
    ),
]


def ask(prompt: str, key: str) -> dict:
    body = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": prompt + "\n\nReply JSON only."},
        ],
        "temperature": 0.0,
        "top_p": 0.9,
        "max_tokens": 700,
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
    for fence in ("```json", "```"):
        text = text.removeprefix(fence).removesuffix("```").strip()
    start, end = text.find("{"), text.rfind("}")
    if start >= 0 and end > start:
        text = text[start:end + 1]
    try:
        return json.loads(text)
    except Exception:
        return {"raw": text[:600]}


def main() -> int:
    key = (os.environ.get("NVIDIA_API_KEY") or "").strip()
    if not key:
        print("! NVIDIA_API_KEY missing")
        return 1
    for label, prompt in QUESTIONS:
        print(f"\n=== {label}")
        try:
            print(json.dumps(ask(prompt, key), ensure_ascii=False, indent=1))
        except urllib.error.HTTPError as exc:
            print(f"  HTTP {exc.code}")
        except Exception as exc:
            print(f"  {type(exc).__name__}: {exc}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
