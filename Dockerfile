FROM node:18-alpine

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install

COPY . .

# Generate the typeorm CLI globally 
RUN npm install -g ts-node typescript

EXPOSE 3000

# We need a small mock server locally since Vercel builds the endpoints into a Lambda
# So we run "npm run dev:local" defined in package.json
CMD [ "npm", "run", "dev:local" ]
