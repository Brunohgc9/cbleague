from collections import Counter

def ehAnagrama(s: str, t: str) -> bool:
    return Counter(s) == Counter(t)
