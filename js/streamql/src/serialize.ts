import { err, ok, Result } from "neverthrow";

import { InvalidQuery, type StreamQLError } from "./errors.js";
import type {
  ClauseSse,
  ClauseStream,
  ClauseWs,
  ExprBool,
  ExprDate,
  ExprInt,
  ExprPreset,
  ExprString,
  Query,
} from "./primitives.js";
import { isPresent } from "./utils.js";

export const serialize = (query: Query): Result<string, StreamQLError> => {
  return serializeClauseRequestResponse(query);
};

const serializeClauseRequestResponse = (
  query: Query,
): Result<string, StreamQLError> => {
  if (isPresent(query.preset)) {
    return serializeExprPreset(query.preset);
  }
  if (isPresent(query.stream)) {
    return serializeClauseStream(query.stream).map((str) => `stream.${str}`);
  }
  if (isPresent(query.websocket)) {
    return serializeClauseWs(query.websocket).map((str) => `ws.${str}`);
  }
  if (isPresent(query.sse)) {
    return serializeClauseSse(query.sse).map((str) => `sse.${str}`);
  }
  if (isPresent(query.AND)) {
    if (query.AND.length !== 2) {
      return err(new InvalidQuery());
    }
    return Result.combine([
      serializeClauseRequestResponse(query.AND[0]),
      serializeClauseRequestResponse(query.AND[1]),
    ]).map(([left, right]) => `(${left} and ${right})`);
  }
  if (isPresent(query.OR)) {
    if (query.OR.length !== 2) {
      return err(new InvalidQuery());
    }
    return Result.combine([
      serializeClauseRequestResponse(query.OR[0]),
      serializeClauseRequestResponse(query.OR[1]),
    ]).map(([left, right]) => `(${left} or ${right})`);
  }
  return ok("()");
};

const serializeClauseWs = (value: ClauseWs): Result<string, StreamQLError> => {
  if (isPresent(value.createdAt)) {
    return serializeExprDate(value.createdAt).map((str) => `created_at.${str}`);
  }
  if (isPresent(value.direction)) {
    return serializeExprString(value.direction).map(
      (str) => `direction.${str}`,
    );
  }
  if (isPresent(value.raw)) {
    return serializeExprString(value.raw).map((str) => `raw.${str}`);
  }
  if (isPresent(value.format)) {
    return serializeExprString(value.format).map((str) => `format.${str}`);
  }
  if (isPresent(value.len)) {
    return serializeExprInt(value.len).map((str) => `len.${str}`);
  }

  return err(new InvalidQuery());
};

const serializeClauseSse = (
  value: ClauseSse,
): Result<string, StreamQLError> => {
  if (isPresent(value.createdAt)) {
    return serializeExprDate(value.createdAt).map((str) => `created_at.${str}`);
  }
  if (isPresent(value.event)) {
    return serializeExprString(value.event).map((str) => `event.${str}`);
  }
  if (isPresent(value.id)) {
    return serializeExprString(value.id).map((str) => `id.${str}`);
  }
  if (isPresent(value.raw)) {
    return serializeExprString(value.raw).map((str) => `raw.${str}`);
  }
  if (isPresent(value.len)) {
    return serializeExprInt(value.len).map((str) => `len.${str}`);
  }

  return err(new InvalidQuery());
};

const serializeClauseStream = (
  value: ClauseStream,
): Result<string, StreamQLError> => {
  if (isPresent(value.host)) {
    return serializeExprString(value.host).map((str) => `host.${str}`);
  }
  if (isPresent(value.path)) {
    return serializeExprString(value.path).map((str) => `path.${str}`);
  }
  if (isPresent(value.source)) {
    return serializeExprString(value.source).map((str) => `source.${str}`);
  }
  if (isPresent(value.protocol)) {
    return serializeExprString(value.protocol).map((str) => `protocol.${str}`);
  }
  if (isPresent(value.port)) {
    return serializeExprInt(value.port).map((str) => `port.${str}`);
  }
  if (isPresent(value.isTLS)) {
    return serializeExprBool(value.isTLS).map((str) => `tls.${str}`);
  }

  return err(new InvalidQuery());
};

const serializeExprPreset = (
  preset: ExprPreset,
): Result<string, StreamQLError> => {
  if ("alias" in preset) {
    return ok(`preset:${preset.alias}`);
  } else {
    return ok(`preset:"${preset.name}"`);
  }
};

const serializeExprInt = (value: ExprInt): Result<string, StreamQLError> => {
  return ok(`${value.operator.toLowerCase()}:${value.value}`);
};

const serializeExprString = (
  value: ExprString,
): Result<string, StreamQLError> => {
  if (value.isRaw) {
    return ok(`${value.operator.toLowerCase()}:/${value.value}/`);
  } else {
    return ok(`${value.operator.toLowerCase()}:${JSON.stringify(value.value)}`);
  }
};

const serializeExprDate = (value: ExprDate): Result<string, StreamQLError> => {
  return ok(`${value.operator.toLowerCase()}:"${value.value}"`);
};

const serializeExprBool = (value: ExprBool): Result<string, StreamQLError> => {
  return ok(`${value.operator.toLowerCase()}:${value.value}`);
};
