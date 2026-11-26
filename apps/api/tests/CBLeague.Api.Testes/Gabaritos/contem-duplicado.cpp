#include <unordered_set>
#include <vector>
using namespace std;

bool contemDuplicado(vector<int> nums) {
    unordered_set<int> vistos;
    for (int n : nums) {
        if (vistos.count(n)) return true;
        vistos.insert(n);
    }
    return false;
}
