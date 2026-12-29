# CBWebReader

CBWebReader is web-based CBR and CBZ file reader implemented in Django with a Vue frontend. The application allows a user to host their collection of digital comics (CBR, CBZ and PDF formats) as a remotely accessible collection.

![CBWebReader Screenshot](assets/cbwebreader.jpg)

## Core technologies

The following technologies will aid development by ensuring a consistent development environment for all developers:

- [docker](https://www.docker.com/get-started)
- [docker-compose](https://docs.docker.com/compose/gettingstarted/)

The primary frameworks and tool's are used within the application:

- [Django 6.1](https://www.djangoproject.com/)
- [python 3.15+](https://www.python.org/)
- [Vue 3](https://vuejs.org/)

## Getting started

The CBWebReader is a Django project and follows the standard conventions for a Django application. To get started just rename the `.env.docker` file in the repo root to `.env`, fill in `DJANGO_SECRET_KEY`, `COMIC_BOOK_HOST_PATH` and the database credentials, and run `docker compose up -d --build`.

The stack is four services: the web app (gunicorn), a cron container that rescans the library, postgres, and nginx serving static/media and proxying to the app on port 8337 (`WEB_PORT`).

## License

This is a [human-readable summary](https://creativecommons.org/licenses/by-sa/4.0/) of (and not a substitute for) the [Attribution-ShareAlike 4.0 International (CC BY-SA 4.0) License]("https://creativecommons.org/licenses/by-sa/4.0/legalcode").
