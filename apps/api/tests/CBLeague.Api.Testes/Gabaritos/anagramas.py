def agruparAnagramas(palavras: list[str]) -> list[list[str]]:
    grupos = {}
    for p in palavras:
        grupos.setdefault(''.join(sorted(p)), []).append(p)
    return list(grupos.values())
