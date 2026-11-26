#include <algorithm>
#include <map>
#include <string>
#include <vector>
using namespace std;

vector<vector<string>> agruparAnagramas(vector<string> palavras) {
    map<string, vector<string>> grupos;
    for (auto& p : palavras) { string k = p; sort(k.begin(), k.end()); grupos[k].push_back(p); }
    vector<vector<string>> r;
    for (auto& par : grupos) r.push_back(par.second);
    return r;
}
