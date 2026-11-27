#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

int sequenciaConsecutiva(vector<int> nums) {
    unordered_set<long long> vistos(nums.begin(), nums.end());
    int melhor = 0;
    for (long long n : vistos) {
        if (vistos.count(n - 1)) continue;
        int tamanho = 1;
        while (vistos.count(n + tamanho)) tamanho++;
        melhor = max(melhor, tamanho);
    }
    return melhor;
}
