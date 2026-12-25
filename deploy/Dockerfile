# Solo sirve la web ya compilada: no hay aplicación, base de datos ni registro de visitas.
FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY dist /site
RUN chmod -R a+rX /site && caddy validate --config /etc/caddy/Caddyfile
