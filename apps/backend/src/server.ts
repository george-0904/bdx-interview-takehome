import fastifyCors from "@fastify/cors";
import Fastify, { type FastifyInstance, type FastifyReply } from "fastify";
import { getErrorResponse } from "./errors.js";
import type { PalindromeRepository } from "./palindromes.js";
import { createPalindrome, listPalindromes } from "./palindromes.js";

interface PaginationQuery {
  page?: unknown;
  pageSize?: unknown;
}

export function createApp(repository: PalindromeRepository): FastifyInstance {
  const app = Fastify({
    logger: false,
  });

  void app.register(fastifyCors, {
    origin: true,
  });

  app.get("/", async () => {
    return {
      name: "Palindrome API",
      frontend: "http://localhost:3000",
      endpoints: {
        health: "/health",
        palindromes: "/palindromes",
      },
    };
  });

  app.get("/health", async () => {
    return { ok: true };
  });

  app.get("/palindromes", async (request, reply) => {
    try {
      return await listPalindromes(repository, request.query as PaginationQuery);
    } catch (error) {
      return sendError(reply, error);
    }
  });

  app.post("/palindromes", async (request, reply) => {
    try {
      const palindrome = await createPalindrome(repository, request.body);
      return reply.code(201).send(palindrome);
    } catch (error) {
      return sendError(reply, error);
    }
  });

  return app;
}

function sendError(reply: FastifyReply, error: unknown): FastifyReply {
  const errorResponse = getErrorResponse(error);
  return reply.code(errorResponse.status).send({ error: errorResponse.error });
}
