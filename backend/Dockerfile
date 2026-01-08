FROM oven/bun:1.3.4

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY ./src ./src

ENV NODE_ENV=production

EXPOSE 3000
CMD ["bun", "run", "src/index.ts"]