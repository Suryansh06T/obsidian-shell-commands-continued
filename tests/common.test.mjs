import test from "node:test";
import assert from "node:assert/strict";
import {
    cloakPassword,
    combineObjects,
    deepEqual,
    escapeMarkdownLinkCharacters,
    getVersionPart,
    inputToFloat,
    isInteger,
    removeFromSet,
    tryTo,
} from "../src/common/commonIndependent.ts";
import {versionCompare} from "../src/lib/version_compare.ts";

test("independent common helpers", () => {
    assert.equal(getVersionPart("1.2.3", "minor"), "2");
    assert.equal(cloakPassword("abc"), "&bull;&bull;&bull;");
    assert.equal(escapeMarkdownLinkCharacters("[a](b)"), "\\[a\\]\\(b\\)");
    assert.equal(inputToFloat("1,234", 2), 1.23);
    assert.equal(isInteger("-5", true), true);
    assert.equal(isInteger("-5", false), false);
    assert.deepEqual([...removeFromSet(new Set([1,2,3]), 2)], [1,3]);
    assert.deepEqual(combineObjects({a:1}, {b:2}), {a:1,b:2});
    assert.equal(deepEqual({a:{b:1}}, {a:{b:1}}), true);
    assert.equal(tryTo(() => "ok", () => "fixed", Error), "ok");
});

test("versionCompare handles semver ordering", () => {
    assert.equal(versionCompare("1.0.0", "0.23.0") > 0, true);
    assert.equal(versionCompare("1.0.0", "1.0.0"), 0);
    assert.equal(Number.isNaN(versionCompare("abc", "1.0.0")), true);
});
