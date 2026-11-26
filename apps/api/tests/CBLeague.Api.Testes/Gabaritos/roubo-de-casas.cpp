#include <algorithm>
#include <vector>
using namespace std;

int roubar(vector<int> casas) {
    int sem = 0, com = 0;
    for (int valor : casas) {
        int melhor = max(com, sem + valor);
        sem = com;
        com = melhor;
    }
    return com;
}
