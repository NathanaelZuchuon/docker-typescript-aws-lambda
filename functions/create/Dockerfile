# Build
FROM node:18-alpine AS build
WORKDIR /app

# deps de la fonction
COPY functions/create/package*.json ./
RUN npm install

# code partagé + source fonction
COPY shared ./shared
COPY functions/create ./func

WORKDIR /app/func
RUN npm run build --force

# Runtime Lambda Node 18
FROM public.ecr.aws/lambda/nodejs:18
WORKDIR /var/task

# dist + node_modules (de la phase build)
COPY --from=build /app/func/dist ./dist
COPY --from=build /app/node_modules ./node_modules

# Handler: dist/handler.handler
CMD [ "dist/handler.handler" ]

