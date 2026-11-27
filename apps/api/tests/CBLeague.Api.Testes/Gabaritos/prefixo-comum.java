class Solucao {
    public String prefixoComum(String[] palavras) {
        String prefixo = palavras[0];
        for (String palavra : palavras) {
            while (!palavra.startsWith(prefixo)) prefixo = prefixo.substring(0, prefixo.length() - 1);
        }
        return prefixo;
    }
}
