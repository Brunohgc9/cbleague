#include <string>
#include <vector>
using namespace std;

string prefixoComum(vector<string> palavras) {
    string prefixo = palavras[0];
    for (auto& palavra : palavras) {
        while (palavra.compare(0, prefixo.size(), prefixo) != 0) prefixo.pop_back();
    }
    return prefixo;
}
