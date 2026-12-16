import { mockAdapter } from "./mock/mockAdapter";

// Thin-Client service facade. Phase 1 binds to mockAdapter;
// Phase 2 (#19) swaps this binding to the OpenAPI-generated Go API client.
export const kcalliftApi = mockAdapter;
