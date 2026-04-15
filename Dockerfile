FROM node:20-bullseye
WORKDIR /app

RUN apt-get update && apt-get install -y python3 python3-pip && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip3 install --no-cache-dir -r requirements.txt

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV PYTHON_PATH=/usr/bin/python3
ENV NODE_ENV=production

CMD ["npm", "start"]
