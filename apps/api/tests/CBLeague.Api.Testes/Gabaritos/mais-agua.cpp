#include <algorithm>
#include <vector>
using namespace std;

int maisAgua(vector<int> alturas) {
    int i = 0, j = (int)alturas.size() - 1, melhor = 0;
    while (i < j) {
        melhor = max(melhor, min(alturas[i], alturas[j]) * (j - i));
        if (alturas[i] < alturas[j]) i++;
        else j--;
    }
    return melhor;
}
