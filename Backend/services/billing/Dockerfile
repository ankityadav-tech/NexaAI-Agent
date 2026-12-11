FROM node:22-alpine

WORKDIR /app

COPY services/billing/package*.json ./
RUN npm ci --omit=dev

COPY services/billing ./

EXPOSE 8004

CMD ["node", "index.js"]
