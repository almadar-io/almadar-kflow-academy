# KFlow

Name what you want to understand. KFlow drafts the goal, lays the concepts out as a map in the order they build on each other, and writes lessons that ask what you already know before they tell you anything new.

KFlow is a `.lolo` program run by [Orb](https://orb.almadar.io). This repo runs it on your own machine, with your own models: nothing leaves your computer.

[Watch the 41-second film](https://almadar-public.fsn1.your-objectstorage.com/kflow/film/kflow-film.mp4).

## Run it

You need Docker and Node 22. The built app is checked in under `dist/`, so `docker compose up` does not compile it.

```bash
node scripts/setup.mjs
docker compose --profile ollama up --build -d
```

`setup.mjs` writes `.env` with fresh secrets (a database password and the sign-in key). Then give the bundled Ollama a chat model and an embedding model, under the names KFlow asks for:

```bash
docker compose exec ollama ollama pull qwen3:8b
docker compose exec ollama ollama cp qwen3:8b kflow
docker compose exec ollama ollama pull nomic-embed-text
docker compose exec ollama ollama cp nomic-embed-text kflow-embed
```

Open http://localhost:3000, sign up with an email and a password, and start a path.

## Use your own model server

KFlow talks to any OpenAI-compatible server on port 11434 that serves a chat model named `kflow` and an embedding model named `kflow-embed`. Set its address in `.env` as an IP address (a host name is only allowed when it is a public one), then start without the Ollama profile:

```bash
docker compose up --build -d
```

How to name the models on common servers:

| Server | Chat model as `kflow` | Embeddings as `kflow-embed` |
|---|---|---|
| Ollama | `ollama cp <model> kflow` | `ollama cp <embedding model> kflow-embed` |
| LM Studio | `lms server start --port 11434`, then `lms load <model> --identifier kflow` | `lms load <embedding model> --identifier kflow-embed` |

One server has to serve both models, since both go to the same address and port.

A model server on the same computer is reached from the containers at your computer's address on the Docker network, not at `localhost`: on Docker Desktop that is usually the address `host.docker.internal` resolves to (look it up with `docker run --rm alpine getent hosts host.docker.internal`). Make the server listen on that interface.

Bigger chat models write better maps and lessons. A model of about 30B parameters works well; 8B works.

## What runs

| Service | Address | What it is |
|---|---|---|
| `kflow` | http://localhost:3000 | KFlow: [`lolo/kflow/organisms/kflow.lolo`](lolo/kflow/organisms/kflow.lolo) |
| `issuer` + `kflow-auth` | http://localhost:3001 | Sign-in: [`lolo/kflow/organisms/kflow-auth.lolo`](lolo/kflow/organisms/kflow-auth.lolo), email and password |
| `postgres` | inside Docker only | Your paths, lessons, progress and accounts |
| `ollama` | inside Docker only | Optional, with `--profile ollama` |

Your data lives in the `pg` Docker volume. `docker compose down` keeps it; `docker compose down -v` deletes it.

## Change it

Everything KFlow does is written in `.lolo` under [`lolo/`](lolo):

- `lolo/kflow/` holds the app's pages: the landing page, the dashboard, a path, a lesson, import, settings and the companion.
- `lolo/knowledge/` holds the knowledge base: the graph of concepts, goals, expanding a level, explaining a concept, practice, answers and the feed.
- `lolo/learning/` holds the interactive instruments lessons embed (a pendulum, a Galton board, a unit circle and more).

`kflow.lolo` composes `std-kflow.lolo` (the hosted KFlow at kflow.almadar.io) and points every model call at your server. After an edit, check it, rebuild `dist/` and restart. The rebuild needs about 3 GB of free memory.

```bash
npm install
npx orb validate lolo/kflow/organisms/kflow.lolo
npm run build
docker compose up --build -d
```

The tests for the atoms are in [`lolo/spec/`](lolo/spec). Run them with `npx orb goldens lolo/spec`.

Learn the language at [orb.almadar.io](https://orb.almadar.io).

## License

[FSL-1.1-ALv2](LICENSE): use it, change it and run it for anything except a competing commercial product; each release becomes Apache 2.0 two years later.
