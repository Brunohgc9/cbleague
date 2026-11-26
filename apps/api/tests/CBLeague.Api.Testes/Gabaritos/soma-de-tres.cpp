#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> somaDeTres(vector<int> nums) {
    sort(nums.begin(), nums.end());
    vector<vector<int>> resposta;
    int n = (int)nums.size();
    for (int i = 0; i + 2 < n; i++) {
        if (i > 0 && nums[i] == nums[i - 1]) continue;
        int j = i + 1, k = n - 1;
        while (j < k) {
            int soma = nums[i] + nums[j] + nums[k];
            if (soma < 0) j++;
            else if (soma > 0) k--;
            else {
                resposta.push_back({nums[i], nums[j], nums[k]});
                j++;
                while (j < k && nums[j] == nums[j - 1]) j++;
                k--;
            }
        }
    }
    return resposta;
}
