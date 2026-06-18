FROM node:20-alpine

WORKDIR /app
RUN mkdir -p /app/input /app/output

COPY entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

ENTRYPOINT ["/app/entrypoint.sh"]
