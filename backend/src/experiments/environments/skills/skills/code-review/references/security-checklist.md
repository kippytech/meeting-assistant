
# Security Review Checklist

Use this checklist when reviewing code that handles untrusted input,
authentication, authorization, sensitive data, or external integrations.

## Input validation

- Validate inputs at trust boundaries.
- Reject malformed or unexpected input.
- Avoid assuming client-side validation is sufficient.
- Use parameterized database queries.

## Authentication

- Verify identity through a trusted authentication mechanism.
- Validate token signatures, expiry and intended audience.
- Avoid accepting identity claims supplied directly by clients.

## Authorization

- Check permissions on the server for every protected operation.
- Enforce resource ownership where applicable.
- Avoid relying exclusively on frontend route protection.

## Secrets

- Never hardcode credentials.
- Never log access tokens, passwords or API keys.
- Never expose environment variables in responses.
- Check that sensitive files are excluded from version control.

## External integrations

- Validate external responses.
- Apply timeouts and appropriate error handling.
- Avoid forwarding sensitive information unnecessarily.

## Reporting

For each finding, report:
- Severity
- Affected file and location
- Explanation of the vulnerability
- Potential impact
- Recommended remediation
