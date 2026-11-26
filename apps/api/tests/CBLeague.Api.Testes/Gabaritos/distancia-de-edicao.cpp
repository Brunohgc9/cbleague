#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int distanciaDeEdicao(string palavra1, string palavra2) {
    int m = (int)palavra1.size(), n = (int)palavra2.size();
    vector<int> anterior(n + 1), atual(n + 1);
    for (int j = 0; j <= n; j++) anterior[j] = j;
    for (int i = 1; i <= m; i++) {
        atual[0] = i;
        for (int j = 1; j <= n; j++) {
            if (palavra1[i - 1] == palavra2[j - 1]) atual[j] = anterior[j - 1];
            else atual[j] = 1 + min({anterior[j], atual[j - 1], anterior[j - 1]});
        }
        swap(anterior, atual);
    }
    return anterior[n];
}
