import { describe, expect, it } from "@jest/globals";
import {
  CollectionActionTypes,
  CollectionReducer,
} from "src/context/collection.context";
import { collectionFactory } from "src/tests/factories/Collection.factory";

describe("CollectionReducer", () => {
  const initialState = {
    collection: null,
    fetchingCollection: true,
    error: null,
    discogsUpstreamOutage: false,
  };

  it("sets collection", () => {
    const mockCollection = collectionFactory.build();
    const action = {
      type: CollectionActionTypes.SetCollection,
      payload: mockCollection,
    } as const;
    const result = CollectionReducer(initialState, action);

    expect(result.collection).toEqual(mockCollection);
  });

  it("returns state unchanged when collection payload is identical", () => {
    const mockCollection = collectionFactory.build();
    const state = {
      ...initialState,
      collection: mockCollection,
    };
    const action = {
      type: CollectionActionTypes.SetCollection,
      payload: mockCollection,
    } as const;
    const result = CollectionReducer(state, action);

    expect(result).toBe(state);
  });

  it("sets fetching collection state", () => {
    const action = {
      type: CollectionActionTypes.SetFetchingCollection,
      payload: false,
    } as const;
    const result = CollectionReducer(initialState, action);

    expect(result.fetchingCollection).toBe(false);
  });

  it("sets error", () => {
    const action = {
      type: CollectionActionTypes.SetError,
      payload: "Error message",
    } as const;
    const result = CollectionReducer(initialState, action);

    expect(result.error).toBe("Error message");
  });

  it("sets discogs upstream outage flag", () => {
    const action = {
      type: CollectionActionTypes.SetDiscogsUpstreamOutage,
      payload: true,
    } as const;
    const result = CollectionReducer(initialState, action);

    expect(result.discogsUpstreamOutage).toBe(true);
  });

  it("resets state", () => {
    const modifiedState = {
      ...initialState,
      fetchingCollection: false,
      error: "Error message",
    };
    const action = {
      type: CollectionActionTypes.ResetState,
      payload: initialState,
    } as const;
    const result = CollectionReducer(modifiedState, action);

    expect(result).toEqual(initialState);
  });

  it("returns state unchanged for unknown action", () => {
    const action = {
      type: "UNKNOWN_ACTION",
      payload: null,
    } as never;
    const result = CollectionReducer(initialState, action);

    expect(result).toEqual(initialState);
  });
});
