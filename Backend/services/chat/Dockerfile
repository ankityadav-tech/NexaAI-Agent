FROM node:22-alpine

WORKDIR /app

COPY services/chat/package*.json ./
RUN npm ci --omit=dev

COPY services/chat ./

EXPOSE 8002

CMD ["node", "index.js"]
