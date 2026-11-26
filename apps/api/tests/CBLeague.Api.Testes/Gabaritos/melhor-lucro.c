int melhorLucro(int* precos, int precosTamanho) {
    int menor = 2147483647, lucro = 0;
    for (int i = 0; i < precosTamanho; i++) {
        if (precos[i] < menor) menor = precos[i];
        if (precos[i] - menor > lucro) lucro = precos[i] - menor;
    }
    return lucro;
}
