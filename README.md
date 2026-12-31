# innovation-hub-frontend

[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_innovation-hub-frontend&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=DEFRA_innovation-hub-frontend)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_innovation-hub-frontend&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=DEFRA_innovation-hub-frontend)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_innovation-hub-frontend&metric=coverage)](https://sonarcloud.io/summary/new_code?id=DEFRA_innovation-hub-frontend)

Core delivery platform Node.js Frontend Template.

- [Requirements](#requirements)
  - [Node.js](#nodejs)
- [Local stack](#local-stack)
  - [Start order](#start-order)
  - [Ports](#ports)
  - [Sign-in stub users](#sign-in-stub-users)
  - [Settings](#settings)
- [Pages](#pages)
  - [Addresses](#addresses)
  - [How a page gets its content](#how-a-page-gets-its-content)
  - [Scripts](#scripts)
  - [Stylesheets](#stylesheets)
- [Server-side Caching](#server-side-caching)
- [Redis](#redis)
- [Local Development](#local-development)
  - [Setup](#setup)
  - [Development](#development)
  - [Production](#production)
  - [Npm scripts](#npm-scripts)
  - [Update dependencies](#update-dependencies)
  - [Formatting](#formatting)
    - [Windows prettier issue](#windows-prettier-issue)
- [Docker](#docker)
  - [Development image](#development-image)
  - [Production image](#production-image)
  - [Docker Compose](#docker-compose)
  - [Dependabot](#dependabot)
  - [SonarCloud](#sonarcloud)
- [Licence](#licence)
  - [About the licence](#about-the-licence)

## Requirements

### Node.js

Please install Node Version Manager [nvm](https://github.com/creationix/nvm)

To use the correct version of Node.js for this application, via nvm:

```bash
cd innovation-hub-frontend
nvm use
```

## Local stack

The whole platform runs on your machine. The backend
([innovation-hub-backend](https://github.com/DEFRA/innovation-hub-backend)) runs in Docker with
the stores, the made-up content and media, and a sign-in stub standing in for Defra's Entra ID.
This service and the admin service
([innovation-hub-admin](https://github.com/DEFRA/innovation-hub-admin)) run with `npm run dev`.

### Start order

1. The backend's stack, from the backend repo: `docker compose up --build -d`. Its README's
   "Local stack" section has the details.
2. This service: put the backend's shared development token in `.env`, which is never committed,
   then start it:

   ```bash
   echo 'BACKEND_DEVELOPMENT_TOKEN=local-development-token' > .env
   npm run dev
   ```

3. The admin service, from its repo: `PORT=3002 npm run dev`.

Then open <http://localhost:3000/>: you are sent to the sign-in stub. Sign in as one of the users
below, and you land on the home page showing the made-up content version.

`npm run dev` reloads the server when `src/server` or `src/config` change, and Vite serves the
stylesheets and scripts as you edit them.

This repo's own [compose.yml](./compose.yml) starts the same stores and sign-in stub, but not the
backend, so pages that need content cannot load. It uses the same ports as the backend's stack:
run one or the other, not both.

### Ports

| Port  | What                                         |
| :---- | :------------------------------------------- |
| 3000  | This service (`PORT`)                        |
| 3001  | Backend                                      |
| 3002  | Admin service                                |
| 4566  | Floci, standing in for AWS: the media bucket |
| 6379  | Redis, for sessions with `npm start`         |
| 8180  | Sign-in stub                                 |
| 27017 | MongoDB, used by the backend                 |

To run this service on another port, set `PORT` and the address the sign-in stub returns to:

```bash
PORT=3005 EXTERNAL_BASE_URL=http://localhost:3005 npm run dev
```

### Sign-in stub users

Every page except the open ones needs sign-in. Locally, sign-in goes to the stub at
`http://localhost:8180/entra`, which the default settings already point at. Its sign-in page asks
for a user name, with no password:

| User name      | Roles                                   | What happens here       |
| :------------- | :-------------------------------------- | :---------------------- |
| `reader`       | `Innovation.Reader`                     | Signed in               |
| `admin`        | `Innovation.Reader`, `Innovation.Admin` | Signed in               |
| any other name | none                                    | The access-refused page |

### Settings

The defaults suit the local stack. The ones you might change:

| Setting                       | Default                                                        | What                                                                                                                                         |
| :---------------------------- | :------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                        | `3000`                                                         | The port this service listens on                                                                                                             |
| `EXTERNAL_BASE_URL`           | `http://localhost:3000`                                        | The address people use, for the sign-in callback                                                                                             |
| `BACKEND_DEVELOPMENT_TOKEN`   | none                                                           | The backend's shared development token. Local only: put it in `.env`                                                                         |
| `BACKEND_URL`                 | `http://localhost:3001`                                        | The backend                                                                                                                                  |
| `ADMIN_URL`                   | `http://localhost:3002`                                        | The admin service, which a card's preview links back to                                                                                      |
| `OIDC_DISCOVERY_URI`          | `http://localhost:8180/entra/.well-known/openid-configuration` | The sign-in provider                                                                                                                         |
| `SESSION_LIFETIME_MS`         | 8 hours                                                        | How long a session lasts before sign-in is needed again                                                                                      |
| `SESSION_REVOCATION_CACHE_MS` | `60000`                                                        | How long to keep the backend's answer to whether an admin ended a person's sessions                                                          |
| `MEDIA_BUCKET`                | `innovation-hub-media`                                         | The media bucket                                                                                                                             |
| `MEDIA_LOCAL_ENDPOINT`        | `http://localhost:4566`                                        | Where the media bucket is locally                                                                                                            |
| `SESSION_CACHE_ENGINE`        | `memory` with `npm run dev`, `redis` with `npm start`          | Where sessions are kept                                                                                                                      |
| `SERVICE_DISPLAY_NAME`        | `Innovation Hub`                                               | The service's name in the header and title of the pages outside the pack (sign-in and sign-out, privacy, cookies, access refused and errors) |

All settings, with their descriptions, are in [src/config/config.js](./src/config/config.js).

## Pages

The service rebuilds every page of today's pack. Pages are Nunjucks templates, under
[src/server/routes/](./src/server/routes/), and each route has its own folder holding:

- `index.js`, the route;
- `controller.js`, which reads the content;
- a `*-view.js`, which turns the content into what the template shows;
- `index.njk`, the template;
- tests.

The copy comes from the content, never from the templates: this repo holds none of the pack's
content, and its tests use made-up fixtures.

Every page needs sign-in except `/health`, `/robots.txt`, sign-in and sign-out, `/privacy`,
`/cookies`, `/access-refused`, and the stylesheet and fonts those pages need. Every response
carries a strict content security policy (no inline styles or scripts) and `noindex`.

### Addresses

| Address                                                 | Page                                                                        | Query parameters                |
| :------------------------------------------------------ | :-------------------------------------------------------------------------- | :------------------------------ |
| `/`                                                     | The pack's home                                                             |                                 |
| `/area/{id}`                                            | An area, laid out by its template (themes, sequencing, hub, stages or wild) |                                 |
| `/experiment/{slug}`                                    | An experiment                                                               |                                 |
| `/assess`                                               | Every idea, by its call                                                     | `call` (one call), `q` (search) |
| `/assess/missions`                                      | The ideas by mission                                                        | `mission` (one mission), `q`    |
| `/assess/teams`                                         | The ideas by team                                                           | `team` (one team), `q`          |
| `/assess/personas`                                      | The ideas by person                                                         |                                 |
| `/assess/themes`                                        | The ideas by theme                                                          |                                 |
| `/workshop`, `/assess/workshop`                         | The workshop                                                                |                                 |
| `/inspired-by`                                          | The people who inspired the pack                                            |                                 |
| `/inspired-by/{person}`, `/inspired-by/{person}/{part}` | A person's story, and its later parts                                       |                                 |
| `/how-we-got-here`                                      | How we got here                                                             |                                 |
| `/how-we-got-here/pipeline-check`                       | The pipeline check                                                          | `rating` (one rating)           |
| `/about`, `/challenges`, `/accessibility`               | The static pages                                                            |                                 |
| `/styleguide`                                           | The style guide                                                             |                                 |
| `/publication`                                          | The printable pack, as A4 sheets                                            | `area` (one area's sheets only) |
| `/media/{name}`                                         | A media file of the active content version, from the bucket                 |                                 |
| `/preview/cards/{id}`                                   | A playcard as its page will look, for its author or an editor (see below)   |                                 |
| `/privacy`, `/cookies`, `/access-refused`               | The open pages                                                              |                                 |

A filtered view is an address of its own, so it can be shared and works without JavaScript. An
unknown value in a query parameter shows the whole list.

Any other address goes to the catch-all route, [routes/addresses/](./src/server/routes/addresses/).
It asks the backend whether the address is one of today's old addresses, and if so redirects to
where that page is now, with a 301; otherwise it answers not found.

A signed-in reader who reaches a missing page sees the pack's "Page not found" page, in its
layout, with the copy from the content's `layout` page
([common/helpers/errors.js](./src/server/common/helpers/errors.js)). Other errors, and a missing
page when that copy cannot be read, show the plain error page.

### Playcards

Playcards are written and reviewed in the admin service, and the backend publishes each approved
card as an experiment of a new content version. To this service a published card is an
experiment like any other: its page, its area and the other views read it from the active
version as they read the rest.

- `/preview/cards/{id}` shows a card that is not yet published, or a change to one, as its page
  will look: the experiment page's template, given the card from the backend's
  `GET /playcards/{id}/view`. The backend answers only the card's author or an editor, and 404 to
  anyone else, so a reader cannot see it. What is chosen at review, such as its number, area and
  drawing, shows as a placeholder until then. Its banner links back to the card in the admin service
  (`ADMIN_URL`).
- An editor can hide a published card. Its page then answers "Page not found", and it leaves its
  area and the inspiration lanes, but other content may still name its number: a card's connected
  ideas, a hub's other flavours, a stages loop, an example's link, the home page's suggested
  starts, a workshop canvas. The pages name such an idea without a link, by its original idea's
  title or its area entry, or by its number alone, and a hub or a loop leaves it out
  ([common/helpers/ideas.js](./src/server/common/helpers/ideas.js)). So hiding a card never
  breaks another page, and showing it again puts the links back.

### How a page gets its content

Each page reads what it shows in one call to the backend's `GET /content/view`, as the signed-in
reader, so every part of the page comes from the same content version
([common/helpers/content.js](./src/server/common/helpers/content.js)). A page asks for:

- its address;
- the items it names, as `kind/key`;
- the kinds it lists whole.

[common/helpers/site.js](./src/server/common/helpers/site.js) adds what every page needs: the
navigation and the footer.

Dates in the copy, such as `{{currentYear}}`, come from the content version's `contentDate`, not
the clock, so a page stays the same from one day to the next.

### Scripts

Pages work without JavaScript; scripts only add to them, and respect reduced motion. Each script
is a module in [src/client/javascripts/components/](./src/client/javascripts/components/). It is
started on any element whose `data-module` names it (see
[application.js](./src/client/javascripts/application.js)).

| Module                                             | What it adds                                                       |
| :------------------------------------------------- | :----------------------------------------------------------------- |
| `back-link`                                        | "Back" goes to the previous page when there is one                 |
| `back-to-top`                                      | The floating "back to top" button                                  |
| `carousel`                                         | Arrows, dots, keys and swipes for a carousel of slides             |
| `chapter-rail`                                     | Marks the chapter being read in the contents rail                  |
| `concept-video`                                    | Opens a concept video in its takeover dialog                       |
| `dismiss-tooltips`                                 | Escape hides hover tooltips (WCAG 1.4.13)                          |
| `example-video`                                    | Plays a silent animation while it is in view, with a pause button  |
| `filters`                                          | Swaps a filtered list in place instead of loading the page         |
| `flip-card`                                        | Turns a two-sided card                                             |
| `pipeline-table`                                   | Opens and closes each idea's finding in the pipeline check         |
| `publication-toolbar`                              | Chooses the publication's area in place, and adds the print button |
| `scale-to-fit`                                     | Scales a fixed-size composition down to its box                    |
| `scroll-memory`, `story-back`, `story-part-scroll` | Keep a reader's place between the stories and their parts          |
| `site-header`                                      | The header's menu, and hiding the header on scroll                 |
| `story-frame`                                      | Scales a person's story poster to the window                       |
| `tabs`                                             | Shows one tab's panel at a time                                    |
| `workshop`                                         | The workshop's notes, share link and download                      |

### Stylesheets

The site's own CSS is the only stylesheet, in
[src/client/stylesheets/](./src/client/stylesheets/):

| Stylesheet         | For                                                                                                             |
| :----------------- | :-------------------------------------------------------------------------------------------------------------- |
| `application.scss` | Every page. Holds today's stylesheet in `site/`, then the `scripted/` rules that scripts switch, then `tokens/` |
| `noscript.scss`    | Linked inside `<noscript>`: shows what the scripts would reveal                                                 |
| `publication.scss` | The publication's A4 sheets, on screen and in print                                                             |
| `styleguide.scss`  | The style guide only                                                                                            |

Today's pages set some values inline, such as an area's colour or a bar's length. Here they are
classes instead, in `tokens/`, which the views pick with
[common/helpers/style-tokens.js](./src/server/common/helpers/style-tokens.js), so no page needs an
inline style.

## Server-side Caching

We use Catbox for server-side caching. By default the service will use CatboxRedis when deployed and CatboxMemory for
local development.
You can override the default behaviour by setting the `SESSION_CACHE_ENGINE` environment variable to either `redis` or
`memory`.

Please note: CatboxMemory (`memory`) is _not_ suitable for production use! The cache will not be shared between each
instance of the service and it will not persist between restarts.

## Redis

Redis is an in-memory key-value store. Every instance of a service has access to the same Redis key-value store similar
to how services might have a database (or MongoDB). All frontend services are given access to a namespaced prefixed that
matches the service name. e.g. `my-service` will have access to everything in Redis that is prefixed with `my-service`.

If your service does not require a session cache to be shared between instances or if you don't require Redis, you can
disable setting `SESSION_CACHE_ENGINE=false` or changing the default value in `src/config/index.js`.

## Proxy

We are using forward-proxy which is set up by default. Services are automatically configured with the proxy environment variables when deployed.

Node.js 24 uses these variables to route outbound HTTP(S) requests through the proxy:

NODE_USE_ENV_PROXY=1
HTTPS_PROXY=...
NO_PROXY=...

No additional proxy configuration is required in the service.

## Local Development

### Setup

Install application dependencies:

```bash
npm install
```

### Git hooks

Install git hooks (optional)

```bash
npm run git:hooks
```

### Development

To run the application in `development` mode run:

```bash
npm run dev
```

### Production

To mimic the application running in `production` mode locally run:

```bash
npm start
```

### Npm scripts

All available Npm scripts can be seen in [package.json](./package.json)
To view them in your command line run:

```bash
npm run
```

### Update dependencies

To update dependencies use [npm-check-updates](https://github.com/raineorshine/npm-check-updates):

> The following script is a good start. Check out all the options on
> the [npm-check-updates](https://github.com/raineorshine/npm-check-updates)

```bash
ncu --interactive --format group
```

### Formatting

#### Windows prettier issue

If you are having issues with formatting of line breaks on Windows update your global git config by running:

```bash
git config --global core.autocrlf false
```

## Docker

### Development image

> [!TIP]
> For Apple Silicon users, you may need to add `--platform linux/amd64` to the `docker run` command to ensure
> compatibility fEx: `docker build --platform=linux/arm64 --no-cache --tag innovation-hub-frontend`

Build:

```bash
docker build --target development --no-cache --tag innovation-hub-frontend:development .
```

Run:

```bash
docker run -p 3000:3000 innovation-hub-frontend:development
```

### Production image

Build:

```bash
docker build --no-cache --tag innovation-hub-frontend .
```

Run:

```bash
docker run -p 3000:3000 innovation-hub-frontend
```

### Docker Compose

A local environment with:

- Floci (replacing Localstack) for AWS services (S3, SQS)
- Redis
- MongoDB
- The sign-in stub
- This service, in production mode.
- A commented out backend example.

It does not run the backend. To work on the whole platform, use the backend's stack instead: see
[Local stack](#local-stack).

```bash
docker compose up --build -d
```

### Dependabot

We have added an example dependabot configuration file to the repository. You can enable it by renaming
the [.github/example.dependabot.yml](.github/example.dependabot.yml) to `.github/dependabot.yml`

### SonarCloud

Instructions for setting up SonarCloud can be found in [sonar-project.properties](./sonar-project.properties).

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government license v3

### About the licence

The Open Government Licence (OGL) was developed by the Controller of Her Majesty's Stationery Office (HMSO) to enable
information providers in the public sector to license the use and re-use of their information under a common open
licence.

It is designed to encourage use and re-use of information freely and flexibly, with only a few conditions.
