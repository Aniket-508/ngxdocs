---
title: OpenAPI
description: "Generate Angular API reference pages and request examples from OpenAPI."
lastUpdated: "2026-08-09"
---

`ngxdocs-openapi` turns an OpenAPI document into structured reference data and Angular UI. It includes schema processing, request sample generators, playground components, localization, and Scalar integration.

## Processing pipeline

Bundle or dereference the input schema, normalize operations and component schemas, then pass the result to the reference UI. The generated pages use the same docs layout, navigation, and search source as handwritten guides.

## Request examples

Generators are available for cURL, JavaScript, Python, Go, Java, C#, and Rust. Keep schema loading on the server or at build time when the source document contains private endpoints.
