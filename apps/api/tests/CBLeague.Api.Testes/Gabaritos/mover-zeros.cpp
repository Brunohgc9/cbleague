#include <vector>
using namespace std;

vector<int> moverZeros(vector<int> nums) {
    size_t escrita = 0;
    for (int n : nums) {
        if (n != 0) nums[escrita++] = n;
    }
    for (size_t i = escrita; i < nums.size(); i++) nums[i] = 0;
    return nums;
}
