FROM node:22-bookworm-slim
# Blender's Python package needs Python 3.13 and these libraries; the rest is Chromium and ffmpeg for video.
RUN apt-get update && apt-get install -y --no-install-recommends chromium ffmpeg ca-certificates curl libxrender1 libxi6 libxkbcommon0 libxxf86vm1 libxfixes3 libsm6 libgl1 libegl1 libgomp1 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci
# Build with --build-arg BLENDER=0 for a smaller image with the motion look only.
ARG BLENDER=1
RUN if [ "$BLENDER" = 1 ]; then curl -LsSf https://astral.sh/uv/install.sh | env UV_INSTALL_DIR=/usr/local/bin sh && UV_PYTHON_INSTALL_DIR=/opt/python uv venv --python 3.13 .venv-blender && uv pip install --python .venv-blender/bin/python bpy==5.3.1; fi
COPY . .
RUN npm run build && mkdir -p /data && chown node:node /data
USER node
ENV HOST=0.0.0.0 STUDIO_DATA=/data NODE_ENV=production
VOLUME /data
EXPOSE 4310
CMD ["npm", "start"]
