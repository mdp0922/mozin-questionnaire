# 阶段 1：构建前端资产
FROM node:20-alpine AS build-stage
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# 阶段 2：使用 Nginx 提供服务
FROM nginx:alpine
# 将构建好的产物复制到 Nginx 默认的 html 目录
COPY --from=build-stage /app/dist /usr/share/nginx/html
# 覆盖默认的 Nginx 配置（用于解决 Vue Router history 模式的 404 问题，以及代理后端 API）
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]