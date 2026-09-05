/*
 * cbleague.h — emissor de trace do CBLeague para C e C++.
 *
 * Cabeçalho único, sem dependência além da libc. Funciona em gcc, clang, MSVC,
 * e dentro de qualquer juiz online que deixe escrever em stdout ou em arquivo.
 *
 *     #define CBLEAGUE_IMPL
 *     #include "cbleague.h"
 *
 *     int main(void) {
 *         cbleague_abrir_arquivo("saida.ndjson", "quicksort", "Quicksort", "c", FONTE);
 *         cbleague_array("a", valores, n, "a");
 *         cbleague_linha(4);
 *         int c = cbleague_comparar_valores("a", i, j, valores[i], valores[j]);
 *         cbleague_fechar();
 *     }
 *
 * Por que um cabeçalho e não uma lib: em C, "adicionar uma dependência" é a
 * parte que faz o aluno desistir. Copiar um arquivo, não.
 */
#ifndef CBLEAGUE_H
#define CBLEAGUE_H

#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef __cplusplus
extern "C" {
#endif

void cbleague_abrir(FILE *saida, const char *algo, const char *titulo, const char *lang, const char *fonte);
void cbleague_abrir_arquivo(const char *caminho, const char *algo, const char *titulo, const char *lang, const char *fonte);
void cbleague_fechar(void);

/* estrutura */
void cbleague_grupo(const char *id, const char *tipo, const char *rotulo);
void cbleague_no(const char *id, const char *grupo, const char *slot, long valor);
void cbleague_no_texto(const char *id, const char *grupo, const char *slot, const char *valor);
void cbleague_remover(const char *id);
void cbleague_escrever(const char *id, long valor);
void cbleague_ligar(const char *de, const char *para, const char *slot);
void cbleague_desligar(const char *de, const char *slot);

/* array: os ids são "<grupo>/<indice>" */
void cbleague_array(const char *grupo, const long *valores, int n, const char *rotulo);
void cbleague_ler(const char *grupo, int i);
void cbleague_definir(const char *grupo, int i, long valor);
int  cbleague_comparar(const char *grupo, int i, int j, long a, long b);
void cbleague_trocar(const char *grupo, int i, int j);
void cbleague_marcar(const char *grupo, int i, const char *papel);
void cbleague_desmarcar(const char *grupo, int i, const char *papel);
void cbleague_ponteiro(const char *nome, const char *grupo, int i); /* i < 0 solta o ponteiro */

/* recursão: devolve o id do frame, que precisa ser passado ao pop */
int  cbleague_chamar(const char *fn, const char *argumentos_json);
void cbleague_retornar(int frame, long valor);
void cbleague_retornar_sem_valor(int frame);

/* pedagogia */
void cbleague_linha(int n);
void cbleague_dizer(const char *texto, int nivel);
void cbleague_prever(const char *pergunta, const char **opcoes, int n_opcoes, int resposta, const char **porques);
void cbleague_invariante(const char *texto, int vale);
void cbleague_custo(const char *rotulo, int n);
void cbleague_falha(const char *tipo, const char *mensagem);
void cbleague_desviar(const char *rotulo, int tomado);

#ifdef CBLEAGUE_IMPL

static FILE *cbleague__saida = NULL;
static int cbleague__fechar_saida = 0;
static int cbleague__proximo_frame = 0;
static int cbleague__pilha[512];
static int cbleague__topo = 0;
static long cbleague__eventos = 0;

#ifndef CBLEAGUE_MAX_EVENTOS
#define CBLEAGUE_MAX_EVENTOS 200000L
#endif

/* Escreve uma string como literal JSON, escapando o que precisa. */
static void cbleague__texto(const char *s) {
    fputc('"', cbleague__saida);
    for (; s && *s; s++) {
        unsigned char c = (unsigned char)*s;
        switch (c) {
            case '"':  fputs("\\\"", cbleague__saida); break;
            case '\\': fputs("\\\\", cbleague__saida); break;
            case '\n': fputs("\\n", cbleague__saida);  break;
            case '\r': fputs("\\r", cbleague__saida);  break;
            case '\t': fputs("\\t", cbleague__saida);  break;
            default:
                if (c < 0x20) fprintf(cbleague__saida, "\\u%04x", c);
                else fputc((int)c, cbleague__saida);
        }
    }
    fputc('"', cbleague__saida);
}

static int cbleague__pode(void) {
    if (cbleague__saida == NULL) return 0;
    if (cbleague__eventos >= CBLEAGUE_MAX_EVENTOS) return 0;
    cbleague__eventos++;
    return 1;
}

void cbleague_abrir(FILE *saida, const char *algo, const char *titulo, const char *lang, const char *fonte) {
    cbleague__saida = saida;
    fputs("{\"v\":1,\"algo\":", cbleague__saida);
    cbleague__texto(algo);
    if (titulo) { fputs(",\"title\":", cbleague__saida); cbleague__texto(titulo); }
    fputs(",\"lang\":", cbleague__saida); cbleague__texto(lang ? lang : "c");
    if (fonte)  { fputs(",\"source\":", cbleague__saida); cbleague__texto(fonte); }
    fputs("}\n", cbleague__saida);
}

void cbleague_abrir_arquivo(const char *caminho, const char *algo, const char *titulo, const char *lang, const char *fonte) {
    FILE *f = fopen(caminho, "wb");
    if (!f) { fprintf(stderr, "cbleague: não consegui abrir %s\n", caminho); exit(1); }
    cbleague__fechar_saida = 1;
    cbleague_abrir(f, algo, titulo, lang, fonte);
}

void cbleague_fechar(void) {
    if (!cbleague__saida) return;
    fflush(cbleague__saida);
    if (cbleague__fechar_saida) fclose(cbleague__saida);
    cbleague__saida = NULL;
}

void cbleague_grupo(const char *id, const char *tipo, const char *rotulo) {
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"group\",\"id\":", cbleague__saida); cbleague__texto(id);
    fputs(",\"kind\":", cbleague__saida); cbleague__texto(tipo);
    if (rotulo) { fputs(",\"label\":", cbleague__saida); cbleague__texto(rotulo); }
    fputs("}\n", cbleague__saida);
}

void cbleague_no(const char *id, const char *grupo, const char *slot, long valor) {
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"node\",\"id\":", cbleague__saida); cbleague__texto(id);
    if (grupo) { fputs(",\"group\":", cbleague__saida); cbleague__texto(grupo); }
    if (slot)  { fputs(",\"slot\":", cbleague__saida);  cbleague__texto(slot); }
    fprintf(cbleague__saida, ",\"value\":%ld}\n", valor);
}

void cbleague_no_texto(const char *id, const char *grupo, const char *slot, const char *valor) {
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"node\",\"id\":", cbleague__saida); cbleague__texto(id);
    if (grupo) { fputs(",\"group\":", cbleague__saida); cbleague__texto(grupo); }
    if (slot)  { fputs(",\"slot\":", cbleague__saida);  cbleague__texto(slot); }
    fputs(",\"value\":", cbleague__saida); cbleague__texto(valor);
    fputs("}\n", cbleague__saida);
}

void cbleague_remover(const char *id) {
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"drop\",\"id\":", cbleague__saida); cbleague__texto(id); fputs("}\n", cbleague__saida);
}

void cbleague_escrever(const char *id, long valor) {
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"set\",\"id\":", cbleague__saida); cbleague__texto(id);
    fprintf(cbleague__saida, ",\"value\":%ld}\n", valor);
}

void cbleague_ligar(const char *de, const char *para, const char *slot) {
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"link\",\"from\":", cbleague__saida); cbleague__texto(de);
    fputs(",\"to\":", cbleague__saida); cbleague__texto(para);
    if (slot) { fputs(",\"slot\":", cbleague__saida); cbleague__texto(slot); }
    fputs("}\n", cbleague__saida);
}

void cbleague_desligar(const char *de, const char *slot) {
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"unlink\",\"from\":", cbleague__saida); cbleague__texto(de);
    if (slot) { fputs(",\"slot\":", cbleague__saida); cbleague__texto(slot); }
    fputs("}\n", cbleague__saida);
}

static void cbleague__celula(char *destino, size_t tamanho, const char *grupo, int i) {
    snprintf(destino, tamanho, "%s/%d", grupo, i);
}

void cbleague_array(const char *grupo, const long *valores, int n, const char *rotulo) {
    char id[128], slot[24];
    int i;
    cbleague_grupo(grupo, "array", rotulo ? rotulo : grupo);
    for (i = 0; i < n; i++) {
        cbleague__celula(id, sizeof id, grupo, i);
        snprintf(slot, sizeof slot, "%d", i);
        cbleague_no(id, grupo, slot, valores[i]);
    }
}

void cbleague_ler(const char *grupo, int i) {
    char id[128];
    if (!cbleague__pode()) return;
    cbleague__celula(id, sizeof id, grupo, i);
    fputs("{\"e\":\"read\",\"id\":", cbleague__saida); cbleague__texto(id); fputs("}\n", cbleague__saida);
}

void cbleague_definir(const char *grupo, int i, long valor) {
    char id[128];
    cbleague__celula(id, sizeof id, grupo, i);
    cbleague_escrever(id, valor);
}

int cbleague_comparar(const char *grupo, int i, int j, long a, long b) {
    char ia[128], ib[128];
    int r = (a < b) ? -1 : (a > b) ? 1 : 0;
    if (!cbleague__pode()) return r;
    cbleague__celula(ia, sizeof ia, grupo, i);
    cbleague__celula(ib, sizeof ib, grupo, j);
    fputs("{\"e\":\"cmp\",\"a\":", cbleague__saida); cbleague__texto(ia);
    fputs(",\"b\":", cbleague__saida); cbleague__texto(ib);
    fprintf(cbleague__saida, ",\"r\":%d}\n", r);
    return r;
}

void cbleague_trocar(const char *grupo, int i, int j) {
    char ia[128], ib[128];
    if (!cbleague__pode()) return;
    cbleague__celula(ia, sizeof ia, grupo, i);
    cbleague__celula(ib, sizeof ib, grupo, j);
    fputs("{\"e\":\"swap\",\"a\":", cbleague__saida); cbleague__texto(ia);
    fputs(",\"b\":", cbleague__saida); cbleague__texto(ib);
    fputs("}\n", cbleague__saida);
}

void cbleague_marcar(const char *grupo, int i, const char *papel) {
    char id[128];
    if (!cbleague__pode()) return;
    cbleague__celula(id, sizeof id, grupo, i);
    fputs("{\"e\":\"mark\",\"ids\":[", cbleague__saida); cbleague__texto(id);
    fputs("],\"role\":", cbleague__saida); cbleague__texto(papel);
    fputs("}\n", cbleague__saida);
}

void cbleague_desmarcar(const char *grupo, int i, const char *papel) {
    char id[128];
    if (!cbleague__pode()) return;
    cbleague__celula(id, sizeof id, grupo, i);
    fputs("{\"e\":\"unmark\",\"ids\":[", cbleague__saida); cbleague__texto(id);
    fputs("],\"role\":", cbleague__saida); cbleague__texto(papel);
    fputs("}\n", cbleague__saida);
}

void cbleague_ponteiro(const char *nome, const char *grupo, int i) {
    char id[128];
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"point\",\"name\":", cbleague__saida); cbleague__texto(nome);
    fputs(",\"to\":", cbleague__saida);
    if (i < 0) { fputs("null", cbleague__saida); }
    else { cbleague__celula(id, sizeof id, grupo, i); cbleague__texto(id); }
    fputs("}\n", cbleague__saida);
}

int cbleague_chamar(const char *fn, const char *argumentos_json) {
    int frame = cbleague__proximo_frame++;
    if (!cbleague__pode()) return frame;
    fprintf(cbleague__saida, "{\"e\":\"push\",\"frame\":\"f%d\",\"fn\":", frame);
    cbleague__texto(fn);
    fputs(",\"args\":", cbleague__saida);
    fputs(argumentos_json ? argumentos_json : "[]", cbleague__saida);
    if (cbleague__topo > 0) fprintf(cbleague__saida, ",\"parent\":\"f%d\"", cbleague__pilha[cbleague__topo - 1]);
    fputs("}\n", cbleague__saida);
    if (cbleague__topo < (int)(sizeof cbleague__pilha / sizeof cbleague__pilha[0])) {
        cbleague__pilha[cbleague__topo++] = frame;
    }
    return frame;
}

static void cbleague__pop(int frame) {
    int i;
    for (i = cbleague__topo - 1; i >= 0; i--) {
        if (cbleague__pilha[i] == frame) {
            memmove(&cbleague__pilha[i], &cbleague__pilha[i + 1], (size_t)(cbleague__topo - i - 1) * sizeof(int));
            cbleague__topo--;
            return;
        }
    }
}

void cbleague_retornar(int frame, long valor) {
    if (cbleague__pode()) fprintf(cbleague__saida, "{\"e\":\"pop\",\"frame\":\"f%d\",\"value\":%ld}\n", frame, valor);
    cbleague__pop(frame);
}

void cbleague_retornar_sem_valor(int frame) {
    if (cbleague__pode()) fprintf(cbleague__saida, "{\"e\":\"pop\",\"frame\":\"f%d\"}\n", frame);
    cbleague__pop(frame);
}

void cbleague_linha(int n) {
    if (!cbleague__pode()) return;
    fprintf(cbleague__saida, "{\"e\":\"line\",\"n\":%d}\n", n);
}

void cbleague_dizer(const char *texto, int nivel) {
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"say\",\"text\":", cbleague__saida); cbleague__texto(texto);
    fprintf(cbleague__saida, ",\"level\":%d}\n", nivel);
}

void cbleague_prever(const char *pergunta, const char **opcoes, int n_opcoes, int resposta, const char **porques) {
    int i;
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"predict\",\"q\":", cbleague__saida); cbleague__texto(pergunta);
    fputs(",\"options\":[", cbleague__saida);
    for (i = 0; i < n_opcoes; i++) { if (i) fputc(',', cbleague__saida); cbleague__texto(opcoes[i]); }
    fprintf(cbleague__saida, "],\"answer\":%d", resposta);
    if (porques) {
        fputs(",\"whyWrong\":[", cbleague__saida);
        for (i = 0; i < n_opcoes; i++) { if (i) fputc(',', cbleague__saida); cbleague__texto(porques[i]); }
        fputc(']', cbleague__saida);
    }
    fputs("}\n", cbleague__saida);
}

void cbleague_invariante(const char *texto, int vale) {
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"inv\",\"text\":", cbleague__saida); cbleague__texto(texto);
    fprintf(cbleague__saida, ",\"holds\":%s}\n", vale ? "true" : "false");
}

void cbleague_custo(const char *rotulo, int n) {
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"cost\",\"label\":", cbleague__saida); cbleague__texto(rotulo);
    fprintf(cbleague__saida, ",\"n\":%d}\n", n);
}

void cbleague_desviar(const char *rotulo, int tomado) {
    if (!cbleague__pode()) return;
    fputs("{\"e\":\"branch\",\"label\":", cbleague__saida); cbleague__texto(rotulo);
    fprintf(cbleague__saida, ",\"taken\":%s}\n", tomado ? "true" : "false");
}

void cbleague_falha(const char *tipo, const char *mensagem) {
    if (!cbleague__saida) return;
    fputs("{\"e\":\"fault\",\"kind\":", cbleague__saida); cbleague__texto(tipo);
    fputs(",\"msg\":", cbleague__saida); cbleague__texto(mensagem);
    fputs("}\n", cbleague__saida);
}

#endif /* CBLEAGUE_IMPL */

#ifdef __cplusplus
}
#endif

#endif /* CBLEAGUE_H */
