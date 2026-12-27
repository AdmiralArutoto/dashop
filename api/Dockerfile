# Stage 1: build the API. This image has the whole .NET SDK, and nothing of it ends up in stage 2.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
# The packages first. Docker reuses this step until the .csproj changes, which makes later builds fast.
COPY Dashop.Api.csproj ./
RUN dotnet restore
COPY . .
RUN dotnet publish --no-restore -o /app

# Stage 2: the image that runs. It has only the runtime and the built API.
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app ./
# The API runs as a normal user and not as root, so that user must own the folder for the data files.
RUN mkdir /data && chown $APP_UID /data
USER $APP_UID
ENTRYPOINT ["dotnet", "Dashop.Api.dll"]
