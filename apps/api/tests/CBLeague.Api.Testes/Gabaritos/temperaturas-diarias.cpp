#include <vector>
using namespace std;

vector<int> temperaturasDiarias(vector<int> temperaturas) {
    int n = (int)temperaturas.size();
    vector<int> resposta(n, 0), pilha;
    for (int i = 0; i < n; i++) {
        while (!pilha.empty() && temperaturas[pilha.back()] < temperaturas[i]) {
            resposta[pilha.back()] = i - pilha.back();
            pilha.pop_back();
        }
        pilha.push_back(i);
    }
    return resposta;
}
