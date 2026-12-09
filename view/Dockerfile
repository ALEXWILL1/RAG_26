# Menggunakan base image Node.js versi ringan
FROM node:20-alpine

WORKDIR /app

# Menyalin daftar package NPM
COPY package*.json ./

# Menginstal dependency Frontend
RUN npm install

# Menyalin seluruh kode UI React/Vite
COPY . .

# Build production bundle agar file JS/CSS memiliki content hash (anti stale cache CDN/browser)
RUN npm run build

EXPOSE 5173

# Menjalankan Vite preview server di port 5173 (mendukung SPA routing & proxy /api)
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5173"]
