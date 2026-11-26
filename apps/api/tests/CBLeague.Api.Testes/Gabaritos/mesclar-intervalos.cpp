#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> mesclarIntervalos(vector<vector<int>> intervalos) {
    sort(intervalos.begin(), intervalos.end());
    vector<vector<int>> resposta;
    for (auto& intervalo : intervalos) {
        if (!resposta.empty() && intervalo[0] <= resposta.back()[1]) {
            resposta.back()[1] = max(resposta.back()[1], intervalo[1]);
        } else {
            resposta.push_back(intervalo);
        }
    }
    return resposta;
}
