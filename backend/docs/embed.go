package docs

import _ "embed"

// OpenAPIJSON embeds the synchronized OpenAPI 3.0.3 contract served at /docs/openapi.json.
//
//go:embed openapi.json
var OpenAPIJSON []byte
