
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY services/agent/package*.json ./services/agent/
RUN cd services/agent && npm ci --omit=dev

COPY services/agent ./services/agent
COPY shared ./shared

EXPOSE 8003

CMD ["node", "services/agent/index.js"]
