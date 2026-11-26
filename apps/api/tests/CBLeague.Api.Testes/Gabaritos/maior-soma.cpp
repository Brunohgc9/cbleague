#include <algorithm>
#include <vector>
using namespace std;

int maiorSoma(vector<int> nums) {
    int atual = nums[0], melhor = nums[0];
    for (size_t i = 1; i < nums.size(); i++) {
        atual = max(nums[i], atual + nums[i]);
        melhor = max(melhor, atual);
    }
    return melhor;
}
