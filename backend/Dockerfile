# Imagen base Node.js Alpine
FROM node:20-alpine AS builder

WORKDIR /app
RUN apk add --no-cache openssl

# Copiar paquetes
COPY package*.json tsconfig.json ./
COPY prisma ./prisma/

RUN npm install

# Copiar codigo fuente
COPY . .

# Generar cliente Prisma y compilar TypeScript
RUN npx prisma generate
RUN npm run build

# Etapa final de ejecucion
FROM node:20-alpine

WORKDIR /app
RUN apk add --no-cache openssl

COPY package*.json tsconfig.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma

EXPOSE 3001

CMD ["node", "dist/server.js"]
