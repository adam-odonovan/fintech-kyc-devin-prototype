# Architecture

The KYC application is the first of several planned internal tools. Assume corporate authentication and managed business data services already exist.

## Integration

Use two replaceable interfaces:

- **Identity:** Provides the current employee's identity and role.
- **Data:** Retrieves KYC cases and saves assignments, decisions, and audit history.

For the prototype, implement these interfaces locally with fictional employees and persistent fictional records. Clearly label the demo-user selector.

## Application design

- Keep business logic independent of the user interface and data source.
- Use consistent conventions and reusable components across future internal applications.
- Select appropriate technologies and document how the demo interfaces could connect to existing corporate services.
