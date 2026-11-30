FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3090

EXPOSE 3090

CMD ["node", "--experimental-sqlite", "server/index.js"]
