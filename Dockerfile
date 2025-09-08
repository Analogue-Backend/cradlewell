FROM node:18

# Set working directory inside container
WORKDIR /usr/src/app

# Copy only package files first (for better caching)
COPY package*.json ./

# Install only production dependencies
RUN npm install --production

# Copy rest of the code
COPY . .

# Expose application port
EXPOSE 8002

# Start app
CMD ["node", "server.js"]

# Use official Node.js LTS version
FROM node:18

# Set working directory inside container
WORKDIR /usr/src/app

# Copy only package files first (for better caching)
COPY package*.json ./

# Install only production dependencies
RUN npm install --production

# Copy rest of the code
COPY . .

# Expose application port
EXPOSE 8001

# Start app
CMD ["node", "server.js"]
