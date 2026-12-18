import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, appendFileSync } from 'node:fs';

const region = process.env.AWS_REGION || 'us-east-1';
const fnName = process.env.API_FUNCTION_NAME || 'store-api-prod';
const roleName = process.env.API_ROLE_NAME || 'store-api-lambda-role';
const tableName = process.env.DYNAMODB_TABLE || 'store';

const sh = (cmd, opts = {}) => execSync(cmd, { stdio: 'pipe', encoding: 'utf8', ...opts }).trim();
const shInherit = (cmd) => execSync(cmd, { stdio: 'inherit' });

const webOrigin = process.env.WEB_ORIGIN || '*';
const envVars = {
  DB_PROVIDER: process.env.DB_PROVIDER || 'dynamodb',
  DYNAMODB_TABLE: tableName,
  AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
  JWT_SECRET: process.env.JWT_SECRET || '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  WOMPI_PUBLIC_KEY: process.env.WOMPI_PUBLIC_KEY || '',
  WOMPI_PRIVATE_KEY: process.env.WOMPI_PRIVATE_KEY || '',
  WOMPI_INTEGRITY_SECRET: process.env.WOMPI_INTEGRITY_SECRET || '',
  WOMPI_EVENTS_SECRET: process.env.WOMPI_EVENTS_SECRET || '',
  WOMPI_BASE_URL: process.env.WOMPI_BASE_URL || '',
  WOMPI_CURRENCY: process.env.WOMPI_CURRENCY || 'COP',
  BASE_FEE_CENTS: process.env.BASE_FEE_CENTS || '300000',
  DELIVERY_FEE_CENTS: process.env.DELIVERY_FEE_CENTS || '500000',
  WEB_ORIGIN: webOrigin,
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || webOrigin,
};

const accountId = sh(`aws sts get-caller-identity --query Account --output text`);
console.log(`Account: ${accountId} region: ${region}`);

const assumeDoc = {
  Version: '2012-10-17',
  Statement: [{ Effect: 'Allow', Principal: { Service: 'lambda.amazonaws.com' }, Action: 'sts:AssumeRole' }],
};
mkdirSync('/tmp/opencode/deploy', { recursive: true });
writeFileSync('/tmp/opencode/deploy/trust.json', JSON.stringify(assumeDoc));

let roleArn;
let roleCreated = false;
try {
  roleArn = sh(`aws iam get-role --role-name ${roleName} --query Role.Arn --output text`);
  console.log(`Using existing role ${roleName}`);
} catch {
  console.log(`Creating role ${roleName}`);
  roleArn = sh(`aws iam create-role --role-name ${roleName} --assume-role-policy-document file:///tmp/opencode/deploy/trust.json --query Role.Arn --output text`);
  roleCreated = true;
}
// Always ensure policies (idempotent)
try { shInherit(`aws iam attach-role-policy --role-name ${roleName} --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole`); } catch { /* may already exist */ }
const ddbPolicy = {
  Version: '2012-10-17',
  Statement: [{ Effect: 'Allow', Action: ['dynamodb:GetItem','dynamodb:PutItem','dynamodb:UpdateItem','dynamodb:DeleteItem','dynamodb:Query','dynamodb:Scan','dynamodb:BatchGetItem'], Resource: [`arn:aws:dynamodb:${region}:${accountId}:table/${tableName}`,`arn:aws:dynamodb:${region}:${accountId}:table/${tableName}/index/*`] }],
};
writeFileSync('/tmp/opencode/deploy/ddb.json', JSON.stringify(ddbPolicy));
shInherit(`aws iam put-role-policy --role-name ${roleName} --policy-name ${roleName}-ddb --policy-document file:///tmp/opencode/deploy/ddb.json`);
if (roleCreated) {
  console.log('Waiting for role propagation...');
  await new Promise((r) => setTimeout(r, 10000));
}

if (!existsSync('apps/api/dist-lambda/main.js')) {
  throw new Error('apps/api/dist-lambda/main.js not found. Build the lambda bundle first.');
}
shInherit('rm -f /tmp/opencode/deploy/api.zip && cd apps/api/dist-lambda && zip -qr /tmp/opencode/deploy/api.zip .');

writeFileSync('/tmp/opencode/deploy/env.json', JSON.stringify({ Variables: envVars }));

let exists = true;
try { sh(`aws lambda get-function --function-name ${fnName} --region ${region}`); } catch { exists = false; }

if (!exists) {
  console.log(`Creating lambda ${fnName}`);
  shInherit(`aws lambda create-function --function-name ${fnName} --runtime nodejs20.x --role ${roleArn} --handler main.handler --zip-file fileb:///tmp/opencode/deploy/api.zip --timeout 30 --memory-size 512 --region ${region} --environment file:///tmp/opencode/deploy/env.json`);
} else {
  console.log(`Updating lambda ${fnName}`);
  shInherit(`aws lambda update-function-code --function-name ${fnName} --zip-file fileb:///tmp/opencode/deploy/api.zip --region ${region}`);
  shInherit(`aws lambda wait function-updated --function-name ${fnName} --region ${region}`);
  shInherit(`aws lambda update-function-configuration --function-name ${fnName} --handler main.handler --runtime nodejs20.x --role ${roleArn} --timeout 30 --memory-size 512 --region ${region} --environment file:///tmp/opencode/deploy/env.json`);
  shInherit(`aws lambda wait function-updated --function-name ${fnName} --region ${region}`);
}

const cors = JSON.stringify({ AllowOrigins: ['*'], AllowMethods: ['*'], AllowHeaders: ['*'] });
let functionUrl;
try {
  functionUrl = sh(`aws lambda get-function-url-config --function-name ${fnName} --region ${region} --query FunctionUrl --output text`);
  console.log(`Existing Function URL: ${functionUrl}`);
  shInherit(`aws lambda update-function-url-config --function-name ${fnName} --auth-type NONE --cors '${cors}' --region ${region}`);
} catch {
  functionUrl = sh(`aws lambda create-function-url-config --function-name ${fnName} --auth-type NONE --cors '${cors}' --region ${region} --query FunctionUrl --output text`);
  try {
    shInherit(`aws lambda add-permission --function-name ${fnName} --statement-id FunctionURLAllowPublicAccess --action lambda:InvokeFunctionUrl --principal "*" --function-url-auth-type NONE --region ${region}`);
  } catch {
    console.log('Permission may already exist');
  }
  try {
    shInherit(`aws lambda add-permission --function-name ${fnName} --statement-id FunctionURLAllowInvokeFunction --action lambda:InvokeFunction --principal "*" --region ${region}`);
  } catch {
    console.log('InvokeFunction permission may already exist');
  }
  console.log(`Created Function URL: ${functionUrl}`);
}

functionUrl = functionUrl.replace(/\/$/, '');
console.log(`API_URL=${functionUrl}`);
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `api_url=${functionUrl}\n`);
}
