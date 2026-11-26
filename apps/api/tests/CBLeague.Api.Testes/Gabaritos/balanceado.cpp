#include <stack>
#include <string>
using namespace std;

bool estaBalanceado(string s) {
    stack<char> pilha;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') { pilha.push(c); continue; }
        char abre = c == ')' ? '(' : c == ']' ? '[' : '{';
        if (pilha.empty() || pilha.top() != abre) return false;
        pilha.pop();
    }
    return pilha.empty();
}
