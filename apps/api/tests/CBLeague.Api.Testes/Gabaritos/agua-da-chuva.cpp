#include <algorithm>
#include <vector>
using namespace std;

int aguaDaChuva(vector<int> alturas) {
    int i = 0, j = (int)alturas.size() - 1, maxEsquerda = 0, maxDireita = 0, total = 0;
    while (i < j) {
        if (alturas[i] < alturas[j]) {
            maxEsquerda = max(maxEsquerda, alturas[i]);
            total += maxEsquerda - alturas[i++];
        } else {
            maxDireita = max(maxDireita, alturas[j]);
            total += maxDireita - alturas[j--];
        }
    }
    return total;
}
