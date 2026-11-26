#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> duasSomas(vector<int> nums, int alvo) {
    unordered_map<int, int> visto;
    for (int i = 0; i < (int)nums.size(); i++) {
        auto achou = visto.find(alvo - nums[i]);
        if (achou != visto.end()) return {achou->second, i};
        visto[nums[i]] = i;
    }
    return {};
}
