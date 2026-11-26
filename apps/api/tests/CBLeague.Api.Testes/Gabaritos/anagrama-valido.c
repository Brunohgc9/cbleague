#include <stdbool.h>
#include <string.h>

bool ehAnagrama(char* s, char* t) {
    if (strlen(s) != strlen(t)) return false;
    int contagem[256] = {0};
    for (const unsigned char* p = (const unsigned char*)s; *p; p++) contagem[*p]++;
    for (const unsigned char* p = (const unsigned char*)t; *p; p++) {
        if (--contagem[*p] < 0) return false;
    }
    return true;
}
