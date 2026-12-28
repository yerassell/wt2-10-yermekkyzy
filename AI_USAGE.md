# AI usage

- Tools: DeepSeek — used as a tutor and as a scaffold generator during the assignment.
- Used for:
  - connecting to Neon PostreSQL
  - explaining concepts I had not used before like PostgreSQL constraints, transactions, `pg`, Postman.
  - scaffolding the PostgreSQL repositories, transaction, report SQL, Nager.Date client with cache and Postman collection.
  - debugging specific problems with me.
- Changed myself:
  - set up a Neon PostgreSQL database and `.env`
  - ran `npm run db:setup` and checked counts in the database
  - tested every endpoint with curl and in Postman
  - found that PostgreSQL returns `23001`, not `23503`, when `ON DELETE RESTRICT` blocks a delete, and added `23001` to the error handler
  - imported the Postman collection/environment and ran all 15 requests
