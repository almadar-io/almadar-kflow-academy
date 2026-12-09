FROM node:22-bookworm-slim AS build
WORKDIR /src
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY lolo lolo
COPY static static
COPY scripts scripts
COPY dist dist
RUN "$(node scripts/orb-binary.mjs)" resolve lolo/kflow/organisms/kflow-auth.lolo -o dist/auth.orb \
 && mkdir -p dist/client/__ \
 && printf '{"issuer":"http://localhost:3001","app":"kflow","googleClientId":"none"}' > dist/client/__/auth.json \
 && cp "$(node scripts/orb-binary.mjs)" /orb

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl && rm -rf /var/lib/apt/lists/*
COPY --from=build /orb /usr/local/bin/orb
RUN useradd --system --create-home --home-dir /app --uid 10001 orb
COPY --from=build --chown=orb /src/dist /app/dist
COPY --from=build --chown=orb /src/node_modules/@almadar/core /app/node_modules/@almadar/core
COPY --from=build --chown=orb /src/node_modules/@almadar/std /app/node_modules/@almadar/std
COPY --from=build --chown=orb /src/package.json /app/node_modules/@almadar/kflow/package.json
COPY --from=build --chown=orb /src/lolo /app/node_modules/@almadar/kflow/lolo
ENV HOME=/app ORB_HANDED_OFF=1 PORT=3000
WORKDIR /app
USER orb
EXPOSE 3000
