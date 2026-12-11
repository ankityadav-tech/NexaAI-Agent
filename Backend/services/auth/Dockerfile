FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY services/auth/package*.json ./auth/
RUN cd auth && npm ci --omit=dev

COPY services/auth ./auth
COPY shared ./shared

EXPOSE 8001

CMD ["node", "auth/index.js"]
