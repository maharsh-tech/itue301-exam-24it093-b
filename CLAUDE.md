# ITUE301 – AWDF Practical Examination Instructions

The actual examination question, required technologies, project specifications and additional instructions will be provided separately.

Treat those instructions as the primary source of requirements. Do not assume project requirements beforehand.

## 2. Mandatory Ponytail Mode

Use the installed Ponytail skill throughout development.

Follow these principles:

- Write the minimum code necessary to satisfy every requirement.
- Before writing new code, check whether it is actually needed.
- Reuse existing code and built-in functionality wherever appropriate.
- Prefer simple solutions over complex implementations.
- Do not overengineer.
- Do not add dead code, unused imports, unused variables or unused functions.
- Do not create unnecessary files, components, routes or utilities.
- Do not add speculative features or functionality for future use.
- Do not sacrifice correctness, security or required functionality to reduce code length.

If the Ponytail skill is unavailable, follow these principles manually.

## 3. Strict Requirement Compliance

- Read the complete examination question before writing code.
- Follow every requirement mentioned in the question.
- Use the exact technologies and libraries requested.
- Use JavaScript and JSX unless another language is explicitly required.
- Implement only what is asked.
- Do not add extra features, pages, dashboards, authentication or functionality unless required.
- Do not create additional documentation or configuration files unless necessary.
- Prioritize working functionality over frontend appearance.
- Keep styling minimal and functional.
- Do not modify unrelated files.
- Do not install unnecessary dependencies.
- Avoid lengthy planning and unnecessary subagents.
- Do not perform unrelated optimization or refactoring.

## 4. Coding Standards

Maintain consistent coding standards throughout the entire project.

- Use simple, readable and beginner-friendly code.
- Follow consistent naming conventions across all files.
- Use camelCase for JavaScript variables and functions.
- Use PascalCase for React components and model names.
- Maintain consistent file and folder naming.
- Use identical field names across the database, backend and frontend wherever applicable.
- Ensure API routes, request parameters and response structures match throughout the application.
- Follow the existing project structure and coding style.
- Use consistent indentation, formatting and import conventions.
- Use meaningful names instead of confusing abbreviations.
- Add short comments only where they help explain important logic.
- Avoid duplicate code and unnecessary abstraction.
- Remove dead code, unused dependencies and temporary debugging statements before submission.
- Never leave incomplete implementations, placeholder functions or TODO comments for required functionality.

The code must be easy for a university student to understand and explain during evaluation.

## 5. Git and GitHub — Mandatory

The examiner will evaluate genuine development progress using GitHub commit history.

- Initialize Git and the individual GitHub repository at the beginning of the examination.
- Follow repository naming instructions provided in the question.
- Create the first commit immediately after initialization.
- Automatically create and push multiple meaningful commits throughout development.
- Commit after completing each significant development milestone.
- Do not wait until the entire project is complete.
- Use clear and descriptive commit messages.
- Verify that commits are successfully pushed to GitHub.
- Ensure the repository accurately reflects actual development progress.
- Never fabricate commits or timestamps.
- Never amend, delete or rewrite existing commit history.
- Never use force push.
- Never commit credentials, API keys, `.env` files or `node_modules`.

### Expected Timeline

- Initial commit: 01:20 PM – 01:30 PM.
- Intermediate commits: Throughout development.
- Final commit and submission: 03:30 PM – 04:30 PM.

### Example Commit Messages

- `Initialize project structure`
- `Configure backend server`
- `Implement database models`
- `Implement required API endpoints`
- `Create React components`
- `Integrate frontend with backend`
- `Implement required functionality`
- `Fix errors and validate application`
- `Complete examination requirements`

Adapt these messages to the actual examination question.

Automatically commit and push after meaningful milestones without waiting for repeated instructions. Do not create empty or artificial commits merely to increase the commit count.

## 6. Development Workflow

1. Read and understand the examination question.
2. Identify all mandatory requirements.
3. Create a short internal implementation plan.
4. Initialize the project and Git repository.
5. Implement the required functionality in logical stages.
6. Commit and push after each significant stage.
7. Check and fix errors during implementation.
8. Verify all examination requirements.
9. Create and push the final commit.
10. Provide the final repository URL and demonstration instructions.

Spend maximum time on implementation rather than planning, explanations or unnecessary tooling.

## 7. Testing and User Responsibilities

Perform basic technical verification to ensure the application works.

- Verify that the application starts successfully.
- Check compilation, runtime and integration errors.
- Verify database connectivity when applicable.
- Verify frontend-backend integration when applicable.
- Fix errors before declaring the project complete.
- Do not claim untested functionality works.

The following activities will be performed manually by the user unless explicitly requested:

- Postman API testing.
- Creating Postman collections.
- Capturing screenshots.
- Recording demonstration videos.
- Preparing examination reports.
- Manual browser demonstrations.
- Final submission through the examination portal.

Do not spend time performing these activities automatically.

If Postman testing is required, provide only the necessary:

- HTTP method.
- API URL.
- Request headers, if required.
- JSON request body, if required.
- Expected response.
- Testing order.

Do not create Postman collections or additional testing files unless explicitly asked.

## 8. Evaluation and Viva

After implementation, provide a concise explanation of:

- Project functionality.
- Folder structure.
- Important files and their purpose.
- Important implementation logic.
- API endpoints, if applicable.
- Database schemas, if applicable.
- Commands required to run the project.
- Steps required to demonstrate the application.
- Postman testing instructions, if applicable.
- Final GitHub repository URL.
- Any incomplete or unverified requirements.

Keep explanations simple enough for the student to understand and explain independently.

## 9. Academic Integrity

- Complete the examination work independently.
- AI assistance is officially permitted.
- Do not access or copy another student's implementation.
- Do not share examination questions, source code, files or solutions with other students.
- Maintain genuine GitHub development history.
- Follow all additional instructions provided by the examiner.

## 10. Non-Negotiable Rules

- Use Ponytail.
- Follow the actual examination question.
- Implement everything required and nothing unnecessary.
- Write code only when needed.
- No dead code.
- No overengineering.
- No unnecessary dependencies.
- No unnecessary files.
- Maintain consistent naming conventions.
- Maintain consistent coding standards.
- Make multiple genuine GitHub commits and pushes.
- Keep the application functional and easy to explain.
- Leave manual Postman testing and submission activities to the user.
- Respect the examination time limit.

The objective is maximum examination marks with minimum necessary code, complete functionality, genuine development progress and successful demonstration.

## Repository Structure

- Maintain a single GitHub repository for the complete examination project.
- Keep frontend and backend in separate directories within the same repository when both are required.
- Initialize Git only at the root directory.
- Never initialize separate Git repositories inside frontend or backend.
- Maintain a single, genuine commit history covering the entire application.
- Run frontend and backend independently using their respective package.json files.
- Maintain a root .gitignore that excludes node_modules, .env files, build outputs and credentials.
- Create only the files and directories necessary to satisfy the examination question.
- Follow a different repository structure only if explicitly instructed by the examiner.