/**
 * AWS Lambda Serverless Entry Point
 * Wraps the Express app using @vendia/serverless-express for deployment on AWS Lambda + API Gateway.
 */
import serverlessExpress from '@vendia/serverless-express';
import app from './server.js';

let serverlessExpressInstance;

async function setup(event, context) {
  serverlessExpressInstance = serverlessExpress({ app });
  return serverlessExpressInstance(event, context);
}

export function handler(event, context) {
  if (serverlessExpressInstance) {
    return serverlessExpressInstance(event, context);
  }
  return setup(event, context);
}
