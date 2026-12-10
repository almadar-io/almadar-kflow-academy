# KFlow on the public Orb base (P-073): the base carries orb, @almadar/core and @almadar/std; this image adds KFlow's
# .lolo and its prebuilt dist/ (npm run build). The issuer serves the install's own kflow-auth.lolo (docker-compose.yml).
ARG BASE=registry.almadar.io/almadar/orb:edge
FROM ${BASE}
COPY --chown=orb package.json /app/node_modules/@almadar/kflow/package.json
COPY --chown=orb lolo /app/node_modules/@almadar/kflow/lolo
COPY --chown=orb dist /app/dist
RUN mkdir -p /app/dist/client/__ \
 && printf '{"issuer":"http://localhost:3001","app":"kflow","googleClientId":"none"}' > /app/dist/client/__/auth.json
ENV PORT=3000
WORKDIR /app
EXPOSE 3000
