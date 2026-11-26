#include <string.h>

int maiorSubstring(char* s) {
    int ultimo[256];
    for (int i = 0; i < 256; i++) ultimo[i] = -1;
    int inicio = 0, melhor = 0, n = strlen(s);
    for (int i = 0; i < n; i++) {
        unsigned char c = s[i];
        if (ultimo[c] >= inicio) inicio = ultimo[c] + 1;
        ultimo[c] = i;
        if (i - inicio + 1 > melhor) melhor = i - inicio + 1;
    }
    return melhor;
}
