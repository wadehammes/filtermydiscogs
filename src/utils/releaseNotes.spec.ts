import { describe, expect, it } from "@jest/globals";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  buildCollectionFieldsMap,
  getEditableConditionFields,
  getReleaseNotes,
  getReleaseNotesDisplay,
  getReleaseNotesSearchText,
  getReleaseNotesTextFieldPickerOptions,
  isConditionCollectionField,
  parseReleaseId,
  parseReleaseNotesTextFieldPickerValue,
  releaseHasStoredConditionNotes,
  sortTextCollectionFields,
  upsertReleaseNote,
} from "src/utils/releaseNotes";

describe("releaseNotes", () => {
  it("parses release id from resource url when top-level id is missing", () => {
    const release = releaseFactory.withResourceUrl(12345);

    expect(parseReleaseId(release)).toBe(12345);
  });

  it("coerces a numeric string basic_information.id before top-level id", () => {
    const release = releaseFactory.build({
      id: 99999,
      basic_information: {
        id: "12345" as unknown as number,
        resource_url: "https://api.discogs.com/releases/12345",
      },
    });

    expect(parseReleaseId(release)).toBe(12345);
  });

  it("ignores a zero numeric string basic_information.id", () => {
    const release = releaseFactory.build({
      id: 777,
      basic_information: {
        id: "0" as unknown as number,
        resource_url: "https://api.discogs.com/releases/777",
      },
    });

    expect(parseReleaseId(release)).toBe(777);
  });

  it("ignores a non-numeric string basic_information.id", () => {
    const release = releaseFactory.build({
      id: 888,
      basic_information: {
        id: "not-a-release-id" as unknown as number,
        resource_url: "https://api.discogs.com/releases/888",
      },
    });

    expect(parseReleaseId(release)).toBe(888);
  });

  it("prefers basic_information.id over top-level id", () => {
    const release = releaseFactory.build({
      id: 99999,
      basic_information: {
        id: 12345,
        resource_url: "https://api.discogs.com/releases/12345",
      },
    });

    expect(parseReleaseId(release)).toBe(12345);
  });

  it("returns an empty array when notes are missing", () => {
    const release = releaseFactory.build({
      notes: undefined,
    });

    expect(getReleaseNotes(release)).toEqual([]);
    expect(getReleaseNotesDisplay({ release, fieldsById: new Map() })).toEqual(
      [],
    );
    expect(getReleaseNotesSearchText(release)).toBe("");
  });

  it("maps note field ids to collection field labels", () => {
    const release = releaseFactory.build({
      notes: [{ field_id: 3, value: "Near Mint sleeve" }],
    });
    const fieldsById = buildCollectionFieldsMap([
      { id: 3, name: "Media", type: "dropdown" },
    ]);

    expect(getReleaseNotesDisplay({ release, fieldsById })).toEqual([
      {
        fieldId: 3,
        label: "Media",
        value: "Near Mint sleeve",
      },
    ]);
  });

  it("omits media and sleeve condition fields from card display", () => {
    const release = releaseFactory.build({
      notes: [
        { field_id: 1, value: "Mint (M)" },
        { field_id: 2, value: "Mint (M)" },
        { field_id: 3, value: "Signed copy" },
      ],
    });
    const fieldsById = buildCollectionFieldsMap([
      { id: 1, name: "Media Condition", type: "dropdown" },
      { id: 2, name: "Sleeve Condition", type: "dropdown" },
      { id: 3, name: "Notes", type: "textarea" },
    ]);

    expect(
      getReleaseNotesDisplay({ release, fieldsById, forCard: true }),
    ).toEqual([
      {
        fieldId: 3,
        label: "Notes",
        value: "Signed copy",
      },
    ]);
  });

  it("includes note text in search helper output", () => {
    const release = releaseFactory.build({
      notes: [{ field_id: 1, value: "Signed copy" }],
    });

    expect(getReleaseNotesSearchText(release)).toBe("signed copy");
  });

  it("identifies media and sleeve condition dropdown fields for editing", () => {
    const mediaField = { id: 1, name: "Media Condition", type: "dropdown" };
    const sleeveField = { id: 2, name: "Sleeve Condition", type: "dropdown" };
    const notesField = { id: 3, name: "Notes", type: "textarea" };
    const otherDropdown = { id: 4, name: "Custom", type: "dropdown" };

    expect(isConditionCollectionField(mediaField)).toBe(true);
    expect(isConditionCollectionField(sleeveField)).toBe(true);
    expect(isConditionCollectionField(notesField)).toBe(false);
    expect(isConditionCollectionField(otherDropdown)).toBe(false);
  });

  it("orders editable condition fields media before sleeve", () => {
    const fields = [
      { id: 2, name: "Sleeve Condition", type: "dropdown", position: 2 },
      { id: 1, name: "Media Condition", type: "dropdown", position: 1 },
    ];

    expect(getEditableConditionFields(fields).map((field) => field.id)).toEqual(
      [1, 2],
    );
  });

  it("detects stored condition notes on a release", () => {
    const release = releaseFactory.build({
      notes: [{ field_id: 1, value: "Near Mint (NM or M-)" }],
    });
    const fields = [
      { id: 1, name: "Media Condition", type: "dropdown" },
      { id: 2, name: "Sleeve Condition", type: "dropdown" },
      { id: 3, name: "Notes", type: "textarea" },
    ];

    expect(releaseHasStoredConditionNotes(release, fields)).toBe(true);
    expect(
      releaseHasStoredConditionNotes(releaseFactory.withEmptyNotes(), fields),
    ).toBe(false);
  });

  it("upserts and removes note values by field id", () => {
    const updated = upsertReleaseNote({
      notes: [{ field_id: 1, value: "Old" }],
      fieldId: 1,
      value: "New",
    });

    expect(updated).toEqual([{ field_id: 1, value: "New" }]);

    const cleared = upsertReleaseNote({
      notes: [{ field_id: 1, value: "New" }],
      fieldId: 1,
      value: "   ",
    });

    expect(cleared).toEqual([]);
  });

  it("marks note field picker options that have trimmed text", () => {
    const sortedTextFields = sortTextCollectionFields([
      { id: 3, name: "Notes", type: "textarea", position: 1 },
      { id: 4, name: "Other Notes", type: "textarea", position: 2 },
    ]);

    expect(
      getReleaseNotesTextFieldPickerOptions(sortedTextFields, {
        "3": " Signed ",
        "4": "   ",
      }),
    ).toEqual([
      { value: "3", label: "Notes", storedCharCount: 8 },
      { value: "4", label: "Other Notes" },
    ]);
  });

  it("parses note field picker select values", () => {
    expect(parseReleaseNotesTextFieldPickerValue("3")).toBe(3);
    expect(parseReleaseNotesTextFieldPickerValue(["3"])).toBeNull();
    expect(parseReleaseNotesTextFieldPickerValue("not-a-number")).toBeNull();
  });
});
