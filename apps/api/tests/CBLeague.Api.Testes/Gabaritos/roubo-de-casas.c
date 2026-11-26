int roubar(int* casas, int casasTamanho) {
    int sem = 0, com = 0;
    for (int i = 0; i < casasTamanho; i++) {
        int melhor = com > sem + casas[i] ? com : sem + casas[i];
        sem = com;
        com = melhor;
    }
    return com;
}
