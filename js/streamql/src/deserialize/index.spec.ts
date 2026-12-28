import { describe, expect, it } from "vitest";

import { OperatorDate, OperatorInt, OperatorString } from "../primitives.js";

import { deserialize } from "./index.js";

const BACKSLASH = "\\";

describe("deserialize", () => {
  it("should fail given an invalid syntax", () => {
    const query = "req.method.eq:";

    const result = deserialize(query);

    expect(result.isErr()).to.be.true;
  });

  it("should parse empty query", () => {
    const query = "";

    const result = deserialize(query);

    expect(result.isOk()).to.be.true;
  });

  it("should parse space query", () => {
    const query = "   ";

    const result = deserialize(query);

    expect(result.isOk()).to.be.true;
  });

  it("should parse empty group", () => {
    const query = "()";

    const result = deserialize(query);

    expect(result.isOk()).to.be.true;
  });

  it("should parse StreamQL expression with escaped backslash", () => {
    const query = `stream.host.eq:"test.com${BACKSLASH}${BACKSLASH}"`;

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      stream: {
        host: {
          operator: OperatorString.Eq,
          value: `test.com\\`,
          isRaw: false,
        },
      },
    });
  });

  it("should parse StreamQL expression with escaped quote", () => {
    const query = `stream.host.eq:"test.com${BACKSLASH + '"'}"`;

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      stream: {
        host: {
          operator: OperatorString.Eq,
          value: `test.com"`,
          isRaw: false,
        },
      },
    });
  });

  it("should parse StreamQL stream expression", () => {
    const query = 'stream.host.eq:"test.com"';

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      stream: {
        host: {
          operator: OperatorString.Eq,
          value: "test.com",
          isRaw: false,
        },
      },
    });
  });

  it("should parse StreamQL ws expression", () => {
    const query = 'ws.format.eq:"binary"';

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      websocket: {
        format: {
          operator: OperatorInt.Eq,
          value: "binary",
          isRaw: false,
        },
      },
    });
  });

  it("should parse StreamQL ws len expression", () => {
    const query = "ws.len.gte:1212";

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      websocket: {
        len: {
          operator: OperatorInt.Gte,
          value: 1212,
        },
      },
    });
  });

  it("should parse StreamQL sse event expression", () => {
    const query = 'sse.event.eq:"message"';

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      sse: {
        event: {
          operator: OperatorString.Eq,
          value: "message",
          isRaw: false,
        },
      },
    });
  });

  it("should parse StreamQL sse id expression", () => {
    const query = "sse.id.regex:/^4[0-9]$/";

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      sse: {
        id: {
          operator: OperatorString.Regex,
          value: "^4[0-9]$",
          isRaw: true,
        },
      },
    });
  });

  it("should parse StreamQL sse raw expression", () => {
    const query = 'sse.raw.cont:"token"';

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      sse: {
        raw: {
          operator: OperatorString.Cont,
          value: "token",
          isRaw: false,
        },
      },
    });
  });

  it("should parse StreamQL sse created_at expression", () => {
    const query = 'sse.created_at.gt:"2026-01-14T12:00:00Z"';

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      sse: {
        createdAt: {
          operator: OperatorDate.Gt,
          value: "2026-01-14T12:00:00Z",
        },
      },
    });
  });

  it("should parse StreamQL sse len expression", () => {
    const query = "sse.len.lt:42";

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      sse: {
        len: {
          operator: OperatorInt.Lt,
          value: 42,
        },
      },
    });
  });

  it("should fail given a websocket field on sse", () => {
    const query = 'sse.format.eq:"binary"';

    const result = deserialize(query);

    expect(result.isErr()).to.be.true;
  });

  it("should fail given a quoted ws len value", () => {
    const query = 'ws.len.lt:"12"';

    const result = deserialize(query);

    expect(result.isErr()).to.be.true;
  });

  it("should parse StreamQL AND expression", () => {
    const query = 'stream.host.cont:"test.com" AND ws.direction.eq:"client"';

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      AND: [
        {
          stream: {
            host: {
              operator: OperatorString.Cont,
              value: "test.com",
              isRaw: false,
            },
          },
        },
        {
          websocket: {
            direction: {
              operator: OperatorString.Eq,
              value: "client",
              isRaw: false,
            },
          },
        },
      ],
    });
  });

  it("should parse StreamQL OR expression", () => {
    const query = "stream.port.eq:440 OR stream.tls.eq:true";

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      OR: [
        {
          stream: {
            port: {
              operator: OperatorString.Eq,
              value: 440,
            },
          },
        },
        {
          stream: {
            isTLS: {
              operator: OperatorString.Eq,
              value: true,
            },
          },
        },
      ],
    });
  });

  it("should parse StreamQL from left to right", () => {
    const query =
      'stream.path.nlike:"%.apng" AND stream.protocol.ne:"ws" AND stream.source.like:"%automate"';

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      AND: [
        {
          AND: [
            {
              stream: {
                path: {
                  operator: OperatorString.Nlike,
                  value: "%.apng",
                  isRaw: false,
                },
              },
            },
            {
              stream: {
                protocol: {
                  operator: OperatorString.Ne,
                  value: "ws",
                  isRaw: false,
                },
              },
            },
          ],
        },
        {
          stream: {
            source: {
              operator: OperatorString.Like,
              value: "%automate",
              isRaw: false,
            },
          },
        },
      ],
    });
  });

  it("should parse StreamQL group expression", () => {
    const query =
      '(stream.host.eq:"test.com" AND ws.direction.ne:"server") OR ws.direction.eq:"server"';

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      OR: [
        {
          AND: [
            {
              stream: {
                host: {
                  operator: OperatorString.Eq,
                  value: "test.com",
                  isRaw: false,
                },
              },
            },
            {
              websocket: {
                direction: {
                  operator: OperatorString.Ne,
                  value: "server",
                  isRaw: false,
                },
              },
            },
          ],
        },
        {
          websocket: {
            direction: {
              operator: OperatorString.Eq,
              value: "server",
              isRaw: false,
            },
          },
        },
      ],
    });
  });
  it("should parse StreamQL preset alias expression", () => {
    const query = "preset:my-preset";

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      preset: {
        alias: "my-preset",
      },
    });
  });

  it("should parse StreamQL preset name expression", () => {
    const query = 'preset:"My preset"';

    const filter = deserialize(query)._unsafeUnwrap();

    expect(filter).to.deep.equal({
      preset: {
        name: "My preset",
      },
    });
  });
});
