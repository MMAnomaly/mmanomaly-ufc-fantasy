import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  fighterIdForResolvedName,
  parseResolutionBatch,
  resolutionDecision,
  suggestionNameKey,
  validateSuggestionDraft,
} from "./fighter-suggestions";

describe("fighter suggestion drafts", () => {
  it("requires a name and keeps an optional class and note", () => {
    const missing = validateSuggestionDraft({
      name: " ",
      classKey: null,
      note: null,
      pendingNameKeys: [],
      pendingCountForUser: 0,
    });
    assert.equal(missing.ok, false);

    const saved = validateSuggestionDraft({
      name: "  José  Aldo ",
      classKey: "mens_featherweight",
      note: " https://www.tapology.com/fightcenter/fighters/jose-aldo ",
      pendingNameKeys: [],
      pendingCountForUser: 0,
    });
    assert.equal(saved.ok, true);
    if (!saved.ok) return;
    assert.equal(saved.draft.name, "José Aldo");
    assert.equal(saved.draft.classKey, "mens_featherweight");
    assert.match(saved.draft.note ?? "", /^https:\/\/www\.tapology\.com/);
  });

  it("blocks a second pending suggestion of the same name and caps open requests", () => {
    const key = suggestionNameKey("Jose Aldo");
    const duplicate = validateSuggestionDraft({
      name: "José Aldo",
      classKey: null,
      note: null,
      pendingNameKeys: [key],
      pendingCountForUser: 0,
    });
    assert.equal(duplicate.ok, false);
    if (!duplicate.ok) assert.match(duplicate.error, /pending suggestion/);

    const capped = validateSuggestionDraft({
      name: "Someone New",
      classKey: "Lightweight",
      note: null,
      pendingNameKeys: [],
      pendingCountForUser: 10,
    });
    assert.equal(capped.ok, false);
  });

  it("rejects a class that is not one of the draft divisions", () => {
    const result = validateSuggestionDraft({
      name: "New Fighter",
      classKey: "atomweight",
      note: null,
      pendingNameKeys: [],
      pendingCountForUser: 0,
    });
    assert.equal(result.ok, false);
  });
});

describe("suggestion resolutions", () => {
  it("parses ADDED and REJECTED batches", () => {
    const parsed = parseResolutionBatch({
      resolutions: [
        { id: "a", status: "added", resolvedName: "Jose Aldo", resolvedClass: "Featherweight" },
        { id: "b", status: "REJECTED", reason: "Not on the UFC roster" },
      ],
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.resolutions[0]?.status, "ADDED");
    if (parsed.resolutions[0]?.status === "ADDED") {
      assert.equal(parsed.resolutions[0].resolvedClassKey, "mens_featherweight");
    }
    assert.equal(parsed.resolutions[1]?.status, "REJECTED");
  });

  it("requires a corrected name to add and a reason to reject", () => {
    assert.equal(parseResolutionBatch({ resolutions: [{ id: "a", status: "ADDED" }] }).ok, false);
    assert.equal(parseResolutionBatch({ resolutions: [{ id: "a", status: "REJECTED" }] }).ok, false);
  });

  it("does not flip a finished suggestion, and can relink an added one", () => {
    assert.equal(resolutionDecision("PENDING", { id: "a", status: "REJECTED", reviewerNote: "No" }).action, "apply");
    assert.equal(
      resolutionDecision("REJECTED", { id: "a", status: "ADDED", resolvedName: "A", resolvedClassKey: null, reviewerNote: null }).action,
      "error",
    );
    assert.equal(
      resolutionDecision("ADDED", { id: "a", status: "ADDED", resolvedName: "A", resolvedClassKey: null, reviewerNote: null }).action,
      "relink",
    );
  });

  it("links a corrected name to an existing fighter and leaves unknown names unlinked", () => {
    const fighters = [
      { id: "jose-aldo", name: "José Aldo", active: true },
      { id: "other", name: "Other Fighter", active: true },
    ];
    assert.equal(fighterIdForResolvedName(fighters, "Jose Aldo"), "jose-aldo");
    assert.equal(fighterIdForResolvedName(fighters, "Brand New"), null);
  });
});
