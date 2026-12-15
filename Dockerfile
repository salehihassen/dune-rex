# Railway builds this image (a Dockerfile takes priority over Railpack's auto-detection,
# which would otherwise treat package.json as a Node app). The image holds only the game.
FROM caddy:2.10.2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY index.html /srv/index.html
COPY vendor/ /srv/vendor/

# Railway injects PORT; Caddy falls back to 8080 without it.
EXPOSE 8080

RUN caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile

CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
