# Use a lightweight Node.js image
FROM node:20-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy package files first so dependencies are cached between builds
COPY package*.json ./

# Install production dependencies only
RUN npm install --omit=dev

# Copy the application source code
COPY src ./src

# The API listens on port 5000 (Cloud Run overrides this with $PORT)
EXPOSE 5000

# Start the API server
CMD ["npm", "start"]
