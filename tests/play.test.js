const assert = require("node:assert/strict");
const test = require("node:test");
const { readFile } = require("node:fs/promises");
const { join } = require("node:path");

const playModule = readFile(join(__dirname, "../docs/lessons/dcn-v2/play.js"))
  .then((source) => import(`data:text/javascript;base64,${source.toString("base64")}`));

test("the first cross layer mixes, crosses, and adds a residual", async () => {
  const { scoreDish } = await playModule;
  assert.deepEqual(scoreDish(0.5, 0.75), {
    input: [0.5, 0.75],
    mixed: [0.75, 0.25],
    crossed: [0.375, 0.1875],
    output: [0.875, 0.9375],
    score: 1.8125,
  });
});

test("zeroing either feature removes the cross while retaining the other feature", async () => {
  const { scoreDish } = await playModule;
  assert.deepEqual(scoreDish(0.75, 0).output, [0.75, 0]);
  assert.deepEqual(scoreDish(0, 0.75).output, [0, 0.75]);
});

test("the controls can move the noodles above and below the fixed bowl", async () => {
  const { scoreDish } = await playModule;
  const bowl = scoreDish(0.4, 0.7).score;
  assert.ok(scoreDish(0.8, 0.4).score > bowl);
  assert.ok(scoreDish(0, 0.4).score < bowl);
});
