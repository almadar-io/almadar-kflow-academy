# KFlow

Name what you want to understand. KFlow drafts the goal, lays the concepts out as a map in the order they build on each other, and writes lessons that ask what you already know before they tell you anything new.

KFlow is a `.lolo` program run by [Orb](https://orb.almadar.io). This repo runs it on your own machine, with your own models. Your account, paths, lessons and notes live in a Postgres database inside Docker, and every model call goes to the model server you choose. The app reaches three public services, and nothing else: `export.arxiv.org` (the companion's paper search), `en.wikipedia.org` and `api.iconify.design` (icons). Those requests carry search words or icon names.

[Watch the 41-second film](https://almadar-public.fsn1.your-objectstorage.com/kflow/film/kflow-film.mp4) of an earlier version.

## Install

You need [Docker](https://docs.docker.com/get-docker/) (Docker Desktop, Colima or Docker Engine) and [Node 22](https://nodejs.org).

```bash
git clone https://github.com/almadar-io/almadar-kflow-academy.git kflow
cd kflow
node scripts/setup.mjs
```

`setup.mjs` writes `.env` with fresh secrets (a database password, a password pepper and the sign-in signing key) and puts the signing key's public half into `lolo/kflow/organisms/kflow-auth.lolo`, so that file shows as changed in git. It is a public key, so committing it leaks nothing. Run `setup.mjs` once: it keeps an existing `.env`.

The built app is checked in under `dist/`, so starting KFlow compiles nothing.

## Run it

KFlow needs a model server that serves two models: a chat model named `kflow` and an embedding model named `kflow-embed`. Pick one of the two ways below.

### With your own model server (recommended)

A model server on your machine uses your GPU and is much faster than the bundled one. It must:

- speak the OpenAI API (`/v1/chat/completions` and `/v1/embeddings`),
- listen on port **11434**,
- serve both models on that one port, under the names `kflow` and `kflow-embed`.

How to set that up on common servers:

| Server | How |
|---|---|
| Ollama | `ollama serve` (port 11434 by default), then `ollama cp <chat model> kflow` and `ollama cp <embedding model> kflow-embed` |
| llama.cpp (`llama-server`) | Router mode with a presets file whose section names are the model names: a `[kflow]` section with `model = <chat .gguf>` and `jinja = true`, and a `[kflow-embed]` section with `model = <embedding .gguf>` and `embeddings = true`. Start it with `llama-server --models-preset presets.ini --port 11434` |
| LM Studio | `lms server start --port 11434`, then `lms load <chat model> --identifier kflow` and `lms load <embedding model> --identifier kflow-embed` |

Then tell KFlow where the server is. The containers cannot use `localhost`; they reach your computer at its address on the Docker network. Find it with:

```bash
docker run --rm alpine getent hosts host.docker.internal
```

That prints an address such as `192.168.5.2` (Colima) or `192.168.65.254` (Docker Desktop). Put it in `.env` as `LLM_HOST=<that address>`. It must be an IP address: a host name is refused unless it is a public one. The server can keep listening on `127.0.0.1`; Docker Desktop and Colima forward that address to it.

Start KFlow:

```bash
docker compose up -d
```

### With the bundled Ollama

If you have no model server, Docker can run Ollama for you. It runs on the CPU (on a Mac, Docker has no GPU), so answers are slow, and an 8B model needs Docker to have at least 8 GB of memory (Docker Desktop: Settings → Resources; Colima: `colima start --memory 8`). `.env` already points `LLM_HOST` at it.

```bash
docker compose --profile ollama up -d
docker compose exec ollama ollama pull qwen3:8b
docker compose exec ollama ollama cp qwen3:8b kflow
docker compose exec ollama ollama pull nomic-embed-text
docker compose exec ollama ollama cp nomic-embed-text kflow-embed
```

### Sign up and start

Open http://localhost:3000, sign up with an email and a password of at least 6 characters, and start a path.

Bigger chat models write better maps and lessons: about 30B parameters works well, 8B works. Expanding a path and writing a lesson ask the model not to think first (`reasoningEffort: "none"` in `kflow.lolo`, sent as `reasoning_effort`), which makes them much faster on thinking models. llama-server honors it; a server that ignores it still answers, just after thinking. If drafting a path fails with "Failed to parse the model response as JSON", press **Try again**. The model returned something other than the JSON KFlow asked for, which smaller and thinking models do now and then.

## Configure

Everything you set lives in `.env`:

| Variable | What it is |
|---|---|
| `LLM_HOST` | Your model server's IP address (the port, 11434, is fixed). `10.250.70.5` is the bundled Ollama. |
| `POSTGRES_PASSWORD` | The database password. The database keeps the one it was created with, so set it before the first start. |
| `AUTH_PASSWORD_SALT` | The pepper mixed into every stored password. Changing it makes every existing password stop working. |
| `AUTH_ISSUER_SIGNING_KEY` | The key that signs sign-in sessions. Its public half in `kflow-auth.lolo` must match it, so replace both together: delete `.env` and run `setup.mjs` again. That signs everyone out. |

After editing `.env`, apply it with `docker compose up -d`.

These are fixed in the program, and change only by editing it (see [Change it](#change-it)):

- **Addresses.** KFlow is served at `http://localhost:3000` and its sign-in at `http://localhost:3001`. To serve them anywhere else, change `origin` in `lolo/kflow/organisms/kflow.lolo`; `issuer` and the app's `origins` in `lolo/kflow/organisms/kflow-auth.lolo`; and the addresses and `OIDC_ISSUER_URL` in `docker-compose.yml`. Then rebuild.
- **The model server's port (11434) and the model names (`kflow`, `kflow-embed`)**, in `lolo/kflow/organisms/kflow.lolo`.

## What runs

| Service | Address | What it is |
|---|---|---|
| `kflow` | http://localhost:3000 | KFlow: [`lolo/kflow/organisms/kflow.lolo`](lolo/kflow/organisms/kflow.lolo) |
| `issuer` + `kflow-auth` | http://localhost:3001 | Sign-in with email and password: [`lolo/kflow/organisms/kflow-auth.lolo`](lolo/kflow/organisms/kflow-auth.lolo) |
| `postgres` | inside Docker only | Your accounts, paths, lessons and progress |
| `ollama` | inside Docker only | Only with `--profile ollama` |

`docker compose down` stops KFlow and keeps your data (the `pg` volume). `docker compose down -v` deletes your data too.

## Change it

Everything KFlow does is written in `.lolo` under [`lolo/`](lolo):

- `lolo/kflow/organisms/` holds the app. `std-kflow.lolo` is KFlow as kflow.almadar.io serves it, `kflow.lolo` composes it for your own machine and points every model call at your server, and `kflow-auth.lolo` is the sign-in issuer.
- `lolo/kflow/atoms/` holds KFlow's pages and their parts: the dashboard, a path, a lesson, the map, the companion and the rest.
- `lolo/knowledge/` holds what the pages stand on: drafting a goal, laying out concepts, writing lessons, practice, progress and search.
- `lolo/learning/` holds the interactive instruments lessons embed (a pendulum, a Galton board, a unit circle and more).

Everything else KFlow uses comes from Orb's standard library, `@almadar/std`. After an edit, check it, rebuild `dist/` and restart. The rebuild needs about 3 GB of free memory.

```bash
npm install
npx orb validate lolo/kflow/organisms/kflow.lolo
npm run build
docker build -t registry.almadar.io/almadar/kflow:edge .
docker compose up -d
```

`lolo/kflow/atoms`, `lolo/knowledge`, `std-kflow.lolo` and `kflow-story-home.lolo` are copied from Almadar's own repository with `scripts/sync-behaviors.mjs`, where they are written and tested. Change them freely in your copy; in this repository the next release writes over them, so please open an issue instead of a pull request for those files.

Learn the language at [orb.almadar.io](https://orb.almadar.io).

## License

KFlow is source-available under the [Functional Source License 1.1](LICENSE) (FSL-1.1-ALv2). In short:

- You can use it, change it and share it, for yourself, inside your company, for teaching and for research.
- You cannot offer it, or something substantially similar, to others as a commercial product or service that competes with KFlow.
- Each version becomes Apache 2.0 two years after we release it.

The [LICENSE](LICENSE) file is what counts. Orb, the language KFlow is written in, stays under Apache 2.0. Questions: licensing@almadar.io
