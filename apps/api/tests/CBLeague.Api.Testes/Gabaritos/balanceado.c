#include <stdbool.h>
#include <string.h>
#include <stdlib.h>

bool estaBalanceado(char* s) {
    int n = strlen(s), topo = 0;
    char* pilha = malloc(n + 1);
    for (int i = 0; i < n; i++) {
        char c = s[i];
        if (c == '(' || c == '[' || c == '{') { pilha[topo++] = c; continue; }
        char abre = c == ')' ? '(' : c == ']' ? '[' : '{';
        if (topo == 0 || pilha[--topo] != abre) { free(pilha); return false; }
    }
    free(pilha);
    return topo == 0;
}
