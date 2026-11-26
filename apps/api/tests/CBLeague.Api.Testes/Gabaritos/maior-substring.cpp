#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int maiorSubstring(string s) {
    vector<int> ultimo(256, -1);
    int inicio = 0, melhor = 0;
    for (int i = 0; i < (int)s.size(); i++) {
        unsigned char c = s[i];
        if (ultimo[c] >= inicio) inicio = ultimo[c] + 1;
        ultimo[c] = i;
        melhor = max(melhor, i - inicio + 1);
    }
    return melhor;
}
