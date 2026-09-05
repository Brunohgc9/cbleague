/*
 * Quicksort em C, instrumentado.
 *
 * Escolhido de propósito: quicksort é recursivo E mexe em array, então o mesmo
 * trace mostra a árvore de chamadas crescendo em cima e as partições
 * acontecendo embaixo — as duas coisas ao mesmo tempo, que é justamente o que
 * falta quando se estuda quicksort no quadro.
 *
 *   gcc -DCBLEAGUE_IMPL -o exemplo exemplo.c && ./exemplo
 */
#include <stdio.h>

#define CBLEAGUE_IMPL
#include "cbleague.h"

static const char *FONTE =
    "void quicksort(int a[], int lo, int hi) {\n"
    "    if (lo >= hi) return;\n"
    "    int p = particiona(a, lo, hi);\n"
    "    quicksort(a, lo, p - 1);\n"
    "    quicksort(a, p + 1, hi);\n"
    "}\n"
    "\n"
    "int particiona(int a[], int lo, int hi) {\n"
    "    int pivo = a[hi], i = lo - 1;\n"
    "    for (int j = lo; j < hi; j++)\n"
    "        if (a[j] <= pivo) troca(&a[++i], &a[j]);\n"
    "    troca(&a[i + 1], &a[hi]);\n"
    "    return i + 1;\n"
    "}";

static long a[] = {7, 2, 9, 4, 1, 8, 3};
static const int n = (int)(sizeof a / sizeof a[0]);

static void troca(int i, int j) {
    long t = a[i];
    a[i] = a[j];
    a[j] = t;
    cbleague_trocar("a", i, j);
    cbleague_custo("trocas", 1);
}

static int particiona(int lo, int hi) {
    long pivo = a[hi];
    int i = lo - 1, j;

    cbleague_linha(9);
    cbleague_marcar("a", hi, "pivot");
    cbleague_ponteiro("pivo", "a", hi);

    for (j = lo; j < hi; j++) {
        cbleague_linha(10);
        cbleague_ponteiro("j", "a", j);
        cbleague_custo("comparações", 1);

        int menor = cbleague_comparar("a", j, hi, a[j], pivo) <= 0;
        cbleague_desviar("a[j] <= pivo", menor);

        if (menor) {
            cbleague_linha(11);
            i++;
            if (i != j) troca(i, j);
        }
    }

    cbleague_linha(12);
    troca(i + 1, hi);
    cbleague_desmarcar("a", hi, "pivot");
    cbleague_marcar("a", i + 1, "sorted");
    cbleague_ponteiro("pivo", "a", -1);
    return i + 1;
}

static void quicksort(int lo, int hi) {
    char args[64];
    int frame;

    snprintf(args, sizeof args, "[%d,%d]", lo, hi);
    frame = cbleague_chamar("quicksort", args);

    cbleague_linha(2);
    if (lo >= hi) {
        if (lo == hi) cbleague_marcar("a", lo, "sorted");
        cbleague_dizer("faixa de um elemento: já está no lugar", 2);
        cbleague_retornar_sem_valor(frame);
        return;
    }

    cbleague_invariante("depois de particionar, o pivô está na posição final dele", 1);

    cbleague_linha(3);
    int p = particiona(lo, hi);

    cbleague_linha(4);
    quicksort(lo, p - 1);

    cbleague_linha(5);
    quicksort(p + 1, hi);

    cbleague_retornar(frame, p);
}

int main(void) {
    static const char *opcoes[] = {"à esquerda do pivô", "à direita do pivô"};
    static const char *porques[] = {
        "",
        "tudo que é menor ou igual ao pivô vai para a esquerda dele; maiores ficam à direita"};

    cbleague_abrir_arquivo("../traces/c-quicksort.ndjson", "quicksort-c", "Quicksort (C)", "c", FONTE);

    cbleague_array("a", a, n, "a");
    cbleague_dizer("O pivô encontra o lugar definitivo dele em cada partição.", 2);
    cbleague_dizer("o pivô assenta; o resto se divide", 1);

    cbleague_prever("o 2 vai parar onde, depois da primeira partição?", opcoes, 2, 0, porques);

    quicksort(0, n - 1);

    cbleague_invariante("o array inteiro está ordenado", 1);
    cbleague_fechar();

    printf("trace de C escrito com %d elementos\n", n);
    return 0;
}
