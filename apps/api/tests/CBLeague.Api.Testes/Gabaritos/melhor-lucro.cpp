#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int melhorLucro(const vector<int>& precos) {
    int menor = INT_MAX, lucro = 0;
    for (int p : precos) { menor = min(menor, p); lucro = max(lucro, p - menor); }
    return lucro;
}
