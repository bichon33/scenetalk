import { describe, expect, it } from "vitest";
import { extractJson, parseReplyAndMeta } from "./parsing";

describe("parseReplyAndMeta", () => {
  it("strips a well-formed trailing meta tag and parses it", () => {
    const raw = 'Hello there!\n<meta>{"ready":true,"depth":40,"covered":["서사"],"ended":false}</meta>';
    const { reply, meta } = parseReplyAndMeta(raw);
    expect(reply).toBe("Hello there!");
    expect(meta).toEqual({ ready: true, depth: 40, covered: ["서사"], ended: false });
  });

  it("tolerates case and surrounding whitespace in the tag", () => {
    const raw = 'Hi\n<META> {"ready": true, "depth": 10, "covered": [], "ended": false} </META>  \n ';
    const { reply, meta } = parseReplyAndMeta(raw);
    expect(reply).toBe("Hi");
    expect(meta.ready).toBe(true);
  });

  it("falls back to default meta when there is no tag at all", () => {
    const { reply, meta } = parseReplyAndMeta("just a plain reply");
    expect(reply).toBe("just a plain reply");
    expect(meta).toEqual({ ready: false, depth: 0, covered: [], ended: false });
  });

  it("falls back to default meta (but keeps the reply) when the tag JSON is malformed", () => {
    const raw = "Still a reply\n<meta>{not valid json</meta>";
    const { reply, meta } = parseReplyAndMeta(raw);
    expect(reply).toBe("Still a reply");
    expect(meta).toEqual({ ready: false, depth: 0, covered: [], ended: false });
  });
});

describe("extractJson", () => {
  it("returns raw text unchanged when there is no fence", () => {
    expect(extractJson('{"a":1}')).toBe('{"a":1}');
  });

  it("strips a ```json fenced block", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toBe('{"a":1}');
  });

  it("strips a bare ``` fenced block without a language tag", () => {
    expect(extractJson('```\n{"a":1}\n```')).toBe('{"a":1}');
  });
});
