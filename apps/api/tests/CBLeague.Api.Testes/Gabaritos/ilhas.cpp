#include <vector>
using namespace std;

static void afundar(vector<vector<int>>& g, int i, int j) {
    if (i < 0 || i >= (int)g.size() || j < 0 || j >= (int)g[i].size() || g[i][j] != 1) return;
    g[i][j] = 0;
    afundar(g, i + 1, j); afundar(g, i - 1, j); afundar(g, i, j + 1); afundar(g, i, j - 1);
}

int numeroDeIlhas(vector<vector<int>>& grade) {
    int ilhas = 0;
    for (int i = 0; i < (int)grade.size(); i++)
        for (int j = 0; j < (int)grade[i].size(); j++)
            if (grade[i][j] == 1) { ilhas++; afundar(grade, i, j); }
    return ilhas;
}
