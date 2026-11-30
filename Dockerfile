FROM node:16-alpine
WORKDIR /app
ENV PATH /app/node_modules/.bin:$PATH
# The image only runs the app, so npm ci does not download the Cypress app.
ENV CYPRESS_INSTALL_BINARY=0
COPY package.json ./
COPY package-lock.json ./
RUN npm ci --silent
COPY . ./
RUN npm run build
CMD [ "npm", "run", "start" ]
