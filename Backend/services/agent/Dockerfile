FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY services/agent/package*.json ./agent/
RUN cd agent && npm ci --omit=dev

COPY services/agent ./agent
COPY shared ./shared

EXPOSE 8003

CMD ["node", "agent/index.js"]
