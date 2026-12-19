# Static dist is architecture-independent: always compile on the native builder CPU
# instead of emulating Node/Vite under QEMU for linux/arm64.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
# 小内存机器（2G）防 OOM：限制 vite 构建堆内存
ENV NODE_OPTIONS=--max-old-space-size=1024

RUN npm run build

FROM nginx:1.30.6-alpine@sha256:583b7f2fce1cdb8da5ad5c39ebd3c33b98b87d493190e548bdee1fa8c619c311

RUN apk add --no-cache gettext-envsubst
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/cm/
COPY runtime-config.template.js /usr/local/share/cloudmeet/runtime-config.template.js
COPY docker-entrypoint.sh /usr/local/bin/cloudmeet-entrypoint.sh
RUN chmod +x /usr/local/bin/cloudmeet-entrypoint.sh
ENTRYPOINT ["/usr/local/bin/cloudmeet-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]

EXPOSE 80
