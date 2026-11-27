def prefixoComum(palavras: list[str]) -> str:
    prefixo = palavras[0]
    for palavra in palavras:
        while not palavra.startswith(prefixo):
            prefixo = prefixo[:-1]
    return prefixo
