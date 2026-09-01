/*
 * trilho.h — emissor de trace do Trilho para C e C++.
 *
 * Cabeçalho único, sem dependência além da libc. Funciona em gcc, clang, MSVC,
 * e dentro de qualquer juiz online que deixe escrever em stdout ou em arquivo.
 *
 *     #define TRILHO_IMPL
 *     #include "trilho.h"
 *
 *     int main(void) {
 *         trilho_abrir_arquivo("saida.ndjson", "quicksort", "Quicksort", "c", FONTE);
 *         trilho_array("a", valores, n, "a");
 *         trilho_linha(4);
 *         int c = trilho_comparar_valores("a", i, j, valores[i], valores[j]);
 *         trilho_fechar();
 *     }
 *
 * Por que um cabeçalho e não uma lib: em C, "adicionar uma dependência" é a
 * parte que faz o aluno desistir. Copiar um arquivo, não.
 */
#ifndef TRILHO_H
#define TRILHO_H

#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef __cplusplus
extern "C" {
#endif

void trilho_abrir(FILE *saida, const char *algo, const char *titulo, const char *lang, const char *fonte);
void trilho_abrir_arquivo(const char *caminho, const char *algo, const char *titulo, const char *lang, const char *fonte);
void trilho_fechar(void);

/* estrutura */
void trilho_grupo(const char *id, const char *tipo, const char *rotulo);
void trilho_no(const char *id, const char *grupo, const char *slot, long valor);
void trilho_no_texto(const char *id, const char *grupo, const char *slot, const char *valor);
void trilho_remover(const char *id);
void trilho_escrever(const char *id, long valor);
void trilho_ligar(const char *de, const char *para, const char *slot);
void trilho_desligar(const char *de, const char *slot);

/* array: os ids são "<grupo>/<indice>" */
void trilho_array(const char *grupo, const long *valores, int n, const char *rotulo);
void trilho_ler(const char *grupo, int i);
void trilho_definir(const char *grupo, int i, long valor);
int  trilho_comparar(const char *grupo, int i, int j, long a, long b);
void trilho_trocar(const char *grupo, int i, int j);
void trilho_marcar(const char *grupo, int i, const char *papel);
void trilho_desmarcar(const char *grupo, int i, const char *papel);
void trilho_ponteiro(const char *nome, const char *grupo, int i); /* i < 0 solta o ponteiro */

/* recursão: devolve o id do frame, que precisa ser passado ao pop */
int  trilho_chamar(const char *fn, const char *argumentos_json);
void trilho_retornar(int frame, long valor);
void trilho_retornar_sem_valor(int frame);

/* pedagogia */
void trilho_linha(int n);
void trilho_dizer(const char *texto, int nivel);
void trilho_prever(const char *pergunta, const char **opcoes, int n_opcoes, int resposta, const char **porques);
void trilho_invariante(const char *texto, int vale);
void trilho_custo(const char *rotulo, int n);
void trilho_falha(const char *tipo, const char *mensagem);
void trilho_desviar(const char *rotulo, int tomado);

#ifdef TRILHO_IMPL

static FILE *trilho__saida = NULL;
static int trilho__fechar_saida = 0;
static int trilho__proximo_frame = 0;
static int trilho__pilha[512];
static int trilho__topo = 0;
static long trilho__eventos = 0;

#ifndef TRILHO_MAX_EVENTOS
#define TRILHO_MAX_EVENTOS 200000L
#endif

/* Escreve uma string como literal JSON, escapando o que precisa. */
static void trilho__texto(const char *s) {
    fputc('"', trilho__saida);
    for (; s && *s; s++) {
        unsigned char c = (unsigned char)*s;
        switch (c) {
            case '"':  fputs("\\\"", trilho__saida); break;
            case '\\': fputs("\\\\", trilho__saida); break;
            case '\n': fputs("\\n", trilho__saida);  break;
            case '\r': fputs("\\r", trilho__saida);  break;
            case '\t': fputs("\\t", trilho__saida);  break;
            default:
                if (c < 0x20) fprintf(trilho__saida, "\\u%04x", c);
                else fputc((int)c, trilho__saida);
        }
    }
    fputc('"', trilho__saida);
}

static int trilho__pode(void) {
    if (trilho__saida == NULL) return 0;
    if (trilho__eventos >= TRILHO_MAX_EVENTOS) return 0;
    trilho__eventos++;
    return 1;
}

void trilho_abrir(FILE *saida, const char *algo, const char *titulo, const char *lang, const char *fonte) {
    trilho__saida = saida;
    fputs("{\"v\":1,\"algo\":", trilho__saida);
    trilho__texto(algo);
    if (titulo) { fputs(",\"title\":", trilho__saida); trilho__texto(titulo); }
    fputs(",\"lang\":", trilho__saida); trilho__texto(lang ? lang : "c");
    if (fonte)  { fputs(",\"source\":", trilho__saida); trilho__texto(fonte); }
    fputs("}\n", trilho__saida);
}

void trilho_abrir_arquivo(const char *caminho, const char *algo, const char *titulo, const char *lang, const char *fonte) {
    FILE *f = fopen(caminho, "wb");
    if (!f) { fprintf(stderr, "trilho: não consegui abrir %s\n", caminho); exit(1); }
    trilho__fechar_saida = 1;
    trilho_abrir(f, algo, titulo, lang, fonte);
}

void trilho_fechar(void) {
    if (!trilho__saida) return;
    fflush(trilho__saida);
    if (trilho__fechar_saida) fclose(trilho__saida);
    trilho__saida = NULL;
}

void trilho_grupo(const char *id, const char *tipo, const char *rotulo) {
    if (!trilho__pode()) return;
    fputs("{\"e\":\"group\",\"id\":", trilho__saida); trilho__texto(id);
    fputs(",\"kind\":", trilho__saida); trilho__texto(tipo);
    if (rotulo) { fputs(",\"label\":", trilho__saida); trilho__texto(rotulo); }
    fputs("}\n", trilho__saida);
}

void trilho_no(const char *id, const char *grupo, const char *slot, long valor) {
    if (!trilho__pode()) return;
    fputs("{\"e\":\"node\",\"id\":", trilho__saida); trilho__texto(id);
    if (grupo) { fputs(",\"group\":", trilho__saida); trilho__texto(grupo); }
    if (slot)  { fputs(",\"slot\":", trilho__saida);  trilho__texto(slot); }
    fprintf(trilho__saida, ",\"value\":%ld}\n", valor);
}

void trilho_no_texto(const char *id, const char *grupo, const char *slot, const char *valor) {
    if (!trilho__pode()) return;
    fputs("{\"e\":\"node\",\"id\":", trilho__saida); trilho__texto(id);
    if (grupo) { fputs(",\"group\":", trilho__saida); trilho__texto(grupo); }
    if (slot)  { fputs(",\"slot\":", trilho__saida);  trilho__texto(slot); }
    fputs(",\"value\":", trilho__saida); trilho__texto(valor);
    fputs("}\n", trilho__saida);
}

void trilho_remover(const char *id) {
    if (!trilho__pode()) return;
    fputs("{\"e\":\"drop\",\"id\":", trilho__saida); trilho__texto(id); fputs("}\n", trilho__saida);
}

void trilho_escrever(const char *id, long valor) {
    if (!trilho__pode()) return;
    fputs("{\"e\":\"set\",\"id\":", trilho__saida); trilho__texto(id);
    fprintf(trilho__saida, ",\"value\":%ld}\n", valor);
}

void trilho_ligar(const char *de, const char *para, const char *slot) {
    if (!trilho__pode()) return;
    fputs("{\"e\":\"link\",\"from\":", trilho__saida); trilho__texto(de);
    fputs(",\"to\":", trilho__saida); trilho__texto(para);
    if (slot) { fputs(",\"slot\":", trilho__saida); trilho__texto(slot); }
    fputs("}\n", trilho__saida);
}

void trilho_desligar(const char *de, const char *slot) {
    if (!trilho__pode()) return;
    fputs("{\"e\":\"unlink\",\"from\":", trilho__saida); trilho__texto(de);
    if (slot) { fputs(",\"slot\":", trilho__saida); trilho__texto(slot); }
    fputs("}\n", trilho__saida);
}

static void trilho__celula(char *destino, size_t tamanho, const char *grupo, int i) {
    snprintf(destino, tamanho, "%s/%d", grupo, i);
}

void trilho_array(const char *grupo, const long *valores, int n, const char *rotulo) {
    char id[128], slot[24];
    int i;
    trilho_grupo(grupo, "array", rotulo ? rotulo : grupo);
    for (i = 0; i < n; i++) {
        trilho__celula(id, sizeof id, grupo, i);
        snprintf(slot, sizeof slot, "%d", i);
        trilho_no(id, grupo, slot, valores[i]);
    }
}

void trilho_ler(const char *grupo, int i) {
    char id[128];
    if (!trilho__pode()) return;
    trilho__celula(id, sizeof id, grupo, i);
    fputs("{\"e\":\"read\",\"id\":", trilho__saida); trilho__texto(id); fputs("}\n", trilho__saida);
}

void trilho_definir(const char *grupo, int i, long valor) {
    char id[128];
    trilho__celula(id, sizeof id, grupo, i);
    trilho_escrever(id, valor);
}

int trilho_comparar(const char *grupo, int i, int j, long a, long b) {
    char ia[128], ib[128];
    int r = (a < b) ? -1 : (a > b) ? 1 : 0;
    if (!trilho__pode()) return r;
    trilho__celula(ia, sizeof ia, grupo, i);
    trilho__celula(ib, sizeof ib, grupo, j);
    fputs("{\"e\":\"cmp\",\"a\":", trilho__saida); trilho__texto(ia);
    fputs(",\"b\":", trilho__saida); trilho__texto(ib);
    fprintf(trilho__saida, ",\"r\":%d}\n", r);
    return r;
}

void trilho_trocar(const char *grupo, int i, int j) {
    char ia[128], ib[128];
    if (!trilho__pode()) return;
    trilho__celula(ia, sizeof ia, grupo, i);
    trilho__celula(ib, sizeof ib, grupo, j);
    fputs("{\"e\":\"swap\",\"a\":", trilho__saida); trilho__texto(ia);
    fputs(",\"b\":", trilho__saida); trilho__texto(ib);
    fputs("}\n", trilho__saida);
}

void trilho_marcar(const char *grupo, int i, const char *papel) {
    char id[128];
    if (!trilho__pode()) return;
    trilho__celula(id, sizeof id, grupo, i);
    fputs("{\"e\":\"mark\",\"ids\":[", trilho__saida); trilho__texto(id);
    fputs("],\"role\":", trilho__saida); trilho__texto(papel);
    fputs("}\n", trilho__saida);
}

void trilho_desmarcar(const char *grupo, int i, const char *papel) {
    char id[128];
    if (!trilho__pode()) return;
    trilho__celula(id, sizeof id, grupo, i);
    fputs("{\"e\":\"unmark\",\"ids\":[", trilho__saida); trilho__texto(id);
    fputs("],\"role\":", trilho__saida); trilho__texto(papel);
    fputs("}\n", trilho__saida);
}

void trilho_ponteiro(const char *nome, const char *grupo, int i) {
    char id[128];
    if (!trilho__pode()) return;
    fputs("{\"e\":\"point\",\"name\":", trilho__saida); trilho__texto(nome);
    fputs(",\"to\":", trilho__saida);
    if (i < 0) { fputs("null", trilho__saida); }
    else { trilho__celula(id, sizeof id, grupo, i); trilho__texto(id); }
    fputs("}\n", trilho__saida);
}

int trilho_chamar(const char *fn, const char *argumentos_json) {
    int frame = trilho__proximo_frame++;
    if (!trilho__pode()) return frame;
    fprintf(trilho__saida, "{\"e\":\"push\",\"frame\":\"f%d\",\"fn\":", frame);
    trilho__texto(fn);
    fputs(",\"args\":", trilho__saida);
    fputs(argumentos_json ? argumentos_json : "[]", trilho__saida);
    if (trilho__topo > 0) fprintf(trilho__saida, ",\"parent\":\"f%d\"", trilho__pilha[trilho__topo - 1]);
    fputs("}\n", trilho__saida);
    if (trilho__topo < (int)(sizeof trilho__pilha / sizeof trilho__pilha[0])) {
        trilho__pilha[trilho__topo++] = frame;
    }
    return frame;
}

static void trilho__pop(int frame) {
    int i;
    for (i = trilho__topo - 1; i >= 0; i--) {
        if (trilho__pilha[i] == frame) {
            memmove(&trilho__pilha[i], &trilho__pilha[i + 1], (size_t)(trilho__topo - i - 1) * sizeof(int));
            trilho__topo--;
            return;
        }
    }
}

void trilho_retornar(int frame, long valor) {
    if (trilho__pode()) fprintf(trilho__saida, "{\"e\":\"pop\",\"frame\":\"f%d\",\"value\":%ld}\n", frame, valor);
    trilho__pop(frame);
}

void trilho_retornar_sem_valor(int frame) {
    if (trilho__pode()) fprintf(trilho__saida, "{\"e\":\"pop\",\"frame\":\"f%d\"}\n", frame);
    trilho__pop(frame);
}

void trilho_linha(int n) {
    if (!trilho__pode()) return;
    fprintf(trilho__saida, "{\"e\":\"line\",\"n\":%d}\n", n);
}

void trilho_dizer(const char *texto, int nivel) {
    if (!trilho__pode()) return;
    fputs("{\"e\":\"say\",\"text\":", trilho__saida); trilho__texto(texto);
    fprintf(trilho__saida, ",\"level\":%d}\n", nivel);
}

void trilho_prever(const char *pergunta, const char **opcoes, int n_opcoes, int resposta, const char **porques) {
    int i;
    if (!trilho__pode()) return;
    fputs("{\"e\":\"predict\",\"q\":", trilho__saida); trilho__texto(pergunta);
    fputs(",\"options\":[", trilho__saida);
    for (i = 0; i < n_opcoes; i++) { if (i) fputc(',', trilho__saida); trilho__texto(opcoes[i]); }
    fprintf(trilho__saida, "],\"answer\":%d", resposta);
    if (porques) {
        fputs(",\"whyWrong\":[", trilho__saida);
        for (i = 0; i < n_opcoes; i++) { if (i) fputc(',', trilho__saida); trilho__texto(porques[i]); }
        fputc(']', trilho__saida);
    }
    fputs("}\n", trilho__saida);
}

void trilho_invariante(const char *texto, int vale) {
    if (!trilho__pode()) return;
    fputs("{\"e\":\"inv\",\"text\":", trilho__saida); trilho__texto(texto);
    fprintf(trilho__saida, ",\"holds\":%s}\n", vale ? "true" : "false");
}

void trilho_custo(const char *rotulo, int n) {
    if (!trilho__pode()) return;
    fputs("{\"e\":\"cost\",\"label\":", trilho__saida); trilho__texto(rotulo);
    fprintf(trilho__saida, ",\"n\":%d}\n", n);
}

void trilho_desviar(const char *rotulo, int tomado) {
    if (!trilho__pode()) return;
    fputs("{\"e\":\"branch\",\"label\":", trilho__saida); trilho__texto(rotulo);
    fprintf(trilho__saida, ",\"taken\":%s}\n", tomado ? "true" : "false");
}

void trilho_falha(const char *tipo, const char *mensagem) {
    if (!trilho__saida) return;
    fputs("{\"e\":\"fault\",\"kind\":", trilho__saida); trilho__texto(tipo);
    fputs(",\"msg\":", trilho__saida); trilho__texto(mensagem);
    fputs("}\n", trilho__saida);
}

#endif /* TRILHO_IMPL */

#ifdef __cplusplus
}
#endif

#endif /* TRILHO_H */
