# Solo sirve la web ya compilada: no hay aplicación, base de datos ni registro de visitas.
FROM caddy:2.11.9-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY dist /site
RUN chmod -R a+rX /site && caddy validate --config /etc/caddy/Caddyfile
