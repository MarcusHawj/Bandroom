# ---------- Stage 1: Build the React app ----------
FROM node:20-alpine AS build

# Set the working directory inside the container
WORKDIR /app

# Copy package files first so dependencies are cached between builds
COPY package*.json ./

# Install dependencies
RUN npm install

# Accept the backend API URL as a build argument and expose it to Vite
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

# Copy the rest of the source code and build the production bundle
COPY . .
RUN npm run build

# ---------- Stage 2: Serve the built files with nginx ----------
FROM nginx:alpine

# Copy the built files from the build stage into nginx's web folder
COPY --from=build /app/dist /usr/share/nginx/html

# nginx serves on port 80
EXPOSE 80

# Run nginx in the foreground so the container stays running
CMD ["nginx", "-g", "daemon off;"]
