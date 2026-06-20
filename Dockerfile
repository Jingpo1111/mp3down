FROM node:18-alpine

# Install Python and FFmpeg (required for robust yt-dlp operation)
RUN apk add --no-cache python3 ffmpeg

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy the rest of the application
COPY . .

# Expose the port
EXPOSE 3000

# Start the application
CMD ["npm", "start"]
