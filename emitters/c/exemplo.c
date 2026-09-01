/*
 * Quicksort em C, instrumentado.
 *
 * Escolhido de propósito: quicksort é recursivo E mexe em array, então o mesmo
 * trace mostra a árvore de chamadas crescendo em cima e as partições
 * acontecendo embaixo — as duas coisas ao mesmo tempo, que é justamente o que
 * falta quando se estuda quicksort no quadro.
 *
 *   gcc -DTRILHO_IMPL -o exemplo exemplo.c && ./exemplo
 */
#include <stdio.h>

#define TRILHO_IMPL
#include "trilho.h"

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
    trilho_trocar("a", i, j);
    trilho_custo("trocas", 1);
}

static int particiona(int lo, int hi) {
    long pivo = a[hi];
    int i = lo - 1, j;

    trilho_linha(9);
    trilho_marcar("a", hi, "pivot");
    trilho_ponteiro("pivo", "a", hi);

    for (j = lo; j < hi; j++) {
        trilho_linha(10);
        trilho_ponteiro("j", "a", j);
        trilho_custo("comparações", 1);

        int menor = trilho_comparar("a", j, hi, a[j], pivo) <= 0;
        trilho_desviar("a[j] <= pivo", menor);

        if (menor) {
            trilho_linha(11);
            i++;
            if (i != j) troca(i, j);
        }
    }

    trilho_linha(12);
    troca(i + 1, hi);
    trilho_desmarcar("a", hi, "pivot");
    trilho_marcar("a", i + 1, "sorted");
    trilho_ponteiro("pivo", "a", -1);
    return i + 1;
}

static void quicksort(int lo, int hi) {
    char args[64];
    int frame;

    snprintf(args, sizeof args, "[%d,%d]", lo, hi);
    frame = trilho_chamar("quicksort", args);

    trilho_linha(2);
    if (lo >= hi) {
        if (lo == hi) trilho_marcar("a", lo, "sorted");
        trilho_dizer("faixa de um elemento: já está no lugar", 2);
        trilho_retornar_sem_valor(frame);
        return;
    }

    trilho_invariante("depois de particionar, o pivô está na posição final dele", 1);

    trilho_linha(3);
    int p = particiona(lo, hi);

    trilho_linha(4);
    quicksort(lo, p - 1);

    trilho_linha(5);
    quicksort(p + 1, hi);

    trilho_retornar(frame, p);
}

int main(void) {
    static const char *opcoes[] = {"à esquerda do pivô", "à direita do pivô"};
    static const char *porques[] = {
        "",
        "tudo que é menor ou igual ao pivô vai para a esquerda dele; maiores ficam à direita"};

    trilho_abrir_arquivo("../traces/c-quicksort.ndjson", "quicksort-c", "Quicksort (C)", "c", FONTE);

    trilho_array("a", a, n, "a");
    trilho_dizer("O pivô encontra o lugar definitivo dele em cada partição.", 2);
    trilho_dizer("o pivô assenta; o resto se divide", 1);

    trilho_prever("o 2 vai parar onde, depois da primeira partição?", opcoes, 2, 0, porques);

    quicksort(0, n - 1);

    trilho_invariante("o array inteiro está ordenado", 1);
    trilho_fechar();

    printf("trace de C escrito com %d elementos\n", n);
    return 0;
}
