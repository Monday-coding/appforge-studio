FROM node:20-slim

RUN npm install -g expo-cli 2>&1 | tail -3

WORKDIR /app
RUN mkdir -p /app/input /app/output

COPY entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

ENTRYPOINT ["/app/entrypoint.sh"]
