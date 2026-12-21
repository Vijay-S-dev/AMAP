# AMAP · Accessible Multimodal Assembly Platform

AMAP is a web application for assembly workers who need alternatives to precise mouse input. A worker can follow an assigned workflow, navigate steps by hand gesture or spoken command, and request help. Supervisors monitor work and respond to assistance requests. Administrators manage workers, permissions, and interaction settings.

[Project review and known issues](docs/PROJECT_REVIEW.md) · [Architecture](docs/ARCHITECTURE.md) · [Documentation index](docs/README.md)

## How a command travels through AMAP

The Next.js workstation captures input. MediaPipe estimates hand landmarks in the browser. For speech, the browser streams microphone audio to the FastAPI backend, where Vosk transcribes English or Hindi. The application maps recognized inputs to candidate actions. Backend services check the action and its workflow context, then record an execution event in PostgreSQL. The action service reviewed here records software events. Physical equipment integration requires separate verification.

## Quickstart

From the repository root, start the local demo with Docker and Compose v2. The first build downloads the speech models and can take several minutes.

```sh
docker compose up --build -d
docker compose ps
```

Open the [workstation](http://localhost:3000) and sign in with a [seeded demo account](database/seed/README.md). The worker, supervisor, and administrator portals are available at `/worker`, `/organization`, and `/admin` respectively. Explore the [interactive API documentation](http://localhost:8000/docs). Run `docker compose down` to stop the demo and retain its database volume.

## Try hands-free controls

Sign in as a worker and open an assigned workflow. In Gesture Only mode, point your index finger until the virtual pointer rests on a button. Briefly pinch and release to click. With the default mapping, a quick rightward swipe while pointing advances to the next step. The status message reports whether the backend saved the change. A worker’s personalized mapping can change these actions.

In Voice Only mode, select English or Hindi, allow microphone access, and wait for the listening indicator. Say “next step” or “अगला कदम”, then pause. The live caption shows an interim transcription. The workstation acts on the final command and requests a repeat when confidence is low.

## Repository guide

| Directory | Responsibility |
|---|---|
| [frontend](frontend/) | Worker, supervisor, and admin interfaces, browser gesture tracking, microphone capture |
| [backend](backend/) | FastAPI routes, domain services, persistence, and backend tests |
| [ai](ai/) | Python recognition, intent fusion, and personalization algorithms |
| [database](database/) | Ordered migrations, schema, and demo data |
| [tests](tests/) | Cross-component, performance, and security checks |
| [scripts](scripts/) and [deployment](deployment/) | Development tooling, model setup, Docker, and Kubernetes |
| [docs](docs/) and [investigation](investigation/) | Design decisions, engineering reports, and the experiments behind them |

## Verification and contribution

The CI workflow covers backend tests, frontend checks, and the Docker demo. For a dated breakdown of what passed and what failed, see the [project review](docs/PROJECT_REVIEW.md). For commands, coverage policy, and prerequisites, see [Testing and reliability](docs/TESTING_AND_RELIABILITY.md).

[Contributing](CONTRIBUTING.md) · [Security reporting](SECURITY.md) · [MIT license](LICENSE)
