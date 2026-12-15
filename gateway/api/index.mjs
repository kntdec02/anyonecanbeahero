import { handleRequest } from '../src/core.mjs';

export async function GET(request) {
  return handleRequest(request, process.env);
}

export async function POST(request) {
  return handleRequest(request, process.env);
}

export async function OPTIONS(request) {
  return handleRequest(request, process.env);
}
