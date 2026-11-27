#include <deque>
#include <vector>
using namespace std;

vector<int> janelaMaxima(vector<int> nums, int k) {
    deque<int> fila;
    vector<int> resposta;
    for (int i = 0; i < (int)nums.size(); i++) {
        while (!fila.empty() && nums[fila.back()] <= nums[i]) fila.pop_back();
        fila.push_back(i);
        if (fila.front() <= i - k) fila.pop_front();
        if (i >= k - 1) resposta.push_back(nums[fila.front()]);
    }
    return resposta;
}
