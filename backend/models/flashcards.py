from typing import List, Dict
import re

try:
    from keybert import KeyBERT
    _kb = KeyBERT()
except Exception:
    _kb = None

def _basic_keyphrases(text: str, top_k: int = 8) -> List[str]:
    words = re.findall(r"[A-Za-z][A-Za-z\-]{3,}", text)
    freq = {}
    for w in words:
        lw = w.lower()
        freq[lw] = freq.get(lw, 0) + 1
    return [w for w, _ in sorted(freq.items(), key=lambda x: -x[1])[:top_k]]

def _cloze(sentence: str, term: str) -> Dict[str, str]:
    pattern = re.compile(re.escape(term), re.IGNORECASE)
    if pattern.search(sentence):
        q = pattern.sub("_____", sentence)
        return {"front": q.strip(), "back": term}
    return None

def generate_flashcards(summary: str, max_cards: int = 10) -> List[Dict[str, str]]:
    sentences = re.split(r"(?<=[.!?])\s+", summary)
    keyphrases = []
    if _kb:
        try:
            keyphrases = [kp for kp, _ in _kb.extract_keywords(summary, keyphrase_ngram_range=(1,3), stop_words='english', top_n=12)]
        except Exception:
            keyphrases = []
    if not keyphrases:
        keyphrases = _basic_keyphrases(summary, top_k=12)

    cards = []
    used = set()
    for term in keyphrases:
        for s in sentences:
            c = _cloze(s, term)
            if c and (c["front"], c["back"].lower()) not in used:
                cards.append(c)
                used.add((c["front"], c["back"].lower()))
                break
        if len(cards) >= max_cards:
            break
    return cards
