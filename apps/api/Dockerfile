# A API. Note o que não está aqui: nenhum compilador, nenhum interpretador,
# nenhuma ferramenta de linguagem. Esta imagem não sabe executar código de
# aluno nem se quisesse — o que é a garantia mais barata de que ela não executa.

FROM mcr.microsoft.com/dotnet/sdk:9.0 AS compilacao
WORKDIR /fonte

# Os csproj primeiro: assim o `restore` só refaz quando uma dependência muda,
# e não a cada linha de C# editada.
COPY Directory.Build.props ./
COPY src/CBLeague.Api/CBLeague.Api.csproj src/CBLeague.Api/
RUN dotnet restore src/CBLeague.Api/CBLeague.Api.csproj

COPY src/ src/
RUN dotnet publish src/CBLeague.Api/CBLeague.Api.csproj -c Release -o /publicado --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS execucao
WORKDIR /app

# `app` é um usuário sem privilégio que já vem na imagem da Microsoft.
USER app
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080

COPY --from=compilacao /publicado ./
ENTRYPOINT ["dotnet", "CBLeague.Api.dll"]
