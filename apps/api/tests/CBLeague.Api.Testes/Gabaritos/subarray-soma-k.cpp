#include <unordered_map>
#include <vector>
using namespace std;

int subarraysComSoma(vector<int> nums, int k) {
    unordered_map<long long, int> vezes{{0, 1}};
    long long soma = 0;
    int total = 0;
    for (int n : nums) {
        soma += n;
        auto it = vezes.find(soma - k);
        if (it != vezes.end()) total += it->second;
        vezes[soma]++;
    }
    return total;
}
