FROM node:18-alpine AS build
WORKDIR /app
COPY functions/delete/package*.json ./
RUN npm ci
COPY shared ./shared
COPY functions/delete ./
RUN npm run build

FROM public.ecr.aws/lambda/nodejs:18
WORKDIR /var/task
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
CMD [ "dist/handler.handler" ]
