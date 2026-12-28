import type { SyntaxNode } from "@lezer/common";
import { err } from "neverthrow";
import type { Result } from "neverthrow";

import { InvalidQuery, type StreamQLError } from "../errors.js";
import { terms } from "../parser/index.js";
import type { ClauseSse } from "../primitives.js";
import { getChildString, isPresent } from "../utils.js";

import { deserializeDateExpr } from "./expr.date.js";
import { deserializeIntExpr } from "./expr.int.js";
import { deserializeStringExpr } from "./expr.string.js";

export const deserializeSseClause = (
  node: SyntaxNode,
  doc: string,
): Result<ClauseSse, StreamQLError> => {
  const stringField = (() => {
    const child = getChildString(node, terms.SseStringFieldName, doc);

    if (isPresent(child)) {
      switch (child) {
        case "event":
          return "event";
        case "id":
          return "id";
        case "raw":
          return "raw";
      }
    }
  })();

  const dateField = (() => {
    const child = getChildString(node, terms.SseDateFieldName, doc);

    if (isPresent(child)) {
      switch (child) {
        case "created_at":
          return "createdAt";
      }
    }
  })();

  const intField = (() => {
    const child = getChildString(node, terms.SseIntFieldName, doc);

    if (isPresent(child)) {
      switch (child) {
        case "len":
          return "len";
      }
    }
  })();

  const stringFilter = (() => {
    const child = node.getChild(terms.StringExpression);
    if (isPresent(child)) return deserializeStringExpr(child, doc);
  })();

  const dateFilter = (() => {
    const child = node.getChild(terms.DateExpression);
    if (isPresent(child)) return deserializeDateExpr(child, doc);
  })();

  const intFilter = (() => {
    const child = node.getChild(terms.IntExpression);
    if (isPresent(child)) return deserializeIntExpr(child, doc);
  })();

  if (isPresent(stringField) && isPresent(stringFilter)) {
    return stringFilter.map((filter) => {
      return {
        [stringField]: filter,
      };
    });
  }

  if (isPresent(dateField) && isPresent(dateFilter)) {
    return dateFilter.map((filter) => {
      return {
        [dateField]: filter,
      };
    });
  }

  if (isPresent(intField) && isPresent(intFilter)) {
    return intFilter.map((filter) => {
      return {
        [intField]: filter,
      };
    });
  }

  return err(new InvalidQuery());
};
