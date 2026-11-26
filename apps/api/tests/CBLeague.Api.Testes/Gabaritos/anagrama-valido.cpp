#include <string>
#include <unordered_map>
using namespace std;

bool ehAnagrama(string s, string t) {
    if (s.size() != t.size()) return false;
    unordered_map<char, int> contagem;
    for (char c : s) contagem[c]++;
    for (char c : t) {
        if (--contagem[c] < 0) return false;
    }
    return true;
}
