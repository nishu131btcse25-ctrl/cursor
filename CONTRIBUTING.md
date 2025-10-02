# Contributing to SignEdge

We love your input! We want to make contributing to SignEdge as easy and transparent as possible, whether it's:

- Reporting a bug
- Discussing the current state of the code
- Submitting a fix
- Proposing new features
- Becoming a maintainer

## Development Process

We use GitHub to host code, to track issues and feature requests, as well as accept pull requests.

### Pull Requests

1. Fork the repo and create your branch from `develop`.
2. If you've added code that should be tested, add tests.
3. If you've changed APIs, update the documentation.
4. Ensure the test suite passes.
5. Make sure your code lints.
6. Issue that pull request!

### Branch Naming Convention

- `feature/description` - for new features
- `bugfix/description` - for bug fixes
- `hotfix/description` - for critical fixes
- `docs/description` - for documentation updates
- `refactor/description` - for code refactoring

## Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/panasonic/signedge.git
   cd signedge
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment**
   ```bash
   ./scripts/setup.sh
   ```

4. **Start development servers**
   ```bash
   # Terminal 1: Backend
   cd apps/backend && pnpm dev
   
   # Terminal 2: Frontend
   cd apps/cms && pnpm dev
   
   # Terminal 3: Asset Processor
   cd apps/asset-processor && pnpm dev
   ```

## Code Style

We use ESLint and Prettier to maintain code quality and consistency.

### TypeScript Guidelines

- Use TypeScript strict mode
- Prefer interfaces over types for object shapes
- Use meaningful variable and function names
- Add JSDoc comments for public APIs
- Avoid `any` type when possible

### React Guidelines

- Use functional components with hooks
- Prefer custom hooks for reusable logic
- Use TypeScript for prop types
- Follow the single responsibility principle
- Use meaningful component names

### Backend Guidelines

- Use async/await over promises
- Implement proper error handling
- Use middleware for cross-cutting concerns
- Follow RESTful API conventions
- Validate all inputs

## Testing

We use Jest for unit testing and Playwright for end-to-end testing.

### Writing Tests

- Write tests for all new features
- Maintain at least 80% code coverage
- Use descriptive test names
- Follow the AAA pattern (Arrange, Act, Assert)

### Running Tests

```bash
# Run all tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run specific test suite
pnpm test apps/backend

# Run e2e tests
pnpm test:e2e
```

## Commit Messages

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Types

- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation only changes
- `style`: Changes that do not affect the meaning of the code
- `refactor`: A code change that neither fixes a bug nor adds a feature
- `perf`: A code change that improves performance
- `test`: Adding missing tests or correcting existing tests
- `chore`: Changes to the build process or auxiliary tools

### Examples

```
feat(auth): add OAuth2 Google integration

fix(api): resolve memory leak in WebSocket connections

docs(readme): update installation instructions

refactor(database): optimize query performance
```

## Issue Reporting

### Bug Reports

Great Bug Reports tend to have:

- A quick summary and/or background
- Steps to reproduce
  - Be specific!
  - Give sample code if you can
- What you expected would happen
- What actually happens
- Notes (possibly including why you think this might be happening, or stuff you tried that didn't work)

### Feature Requests

Feature requests should include:

- Clear description of the feature
- Use cases and benefits
- Possible implementation approach
- Any relevant mockups or examples

## Code Review Process

1. All submissions require review before merging
2. We use GitHub's review system
3. Reviews should be constructive and respectful
4. Address all feedback before merging
5. Maintainers will merge approved PRs

### Review Checklist

- [ ] Code follows style guidelines
- [ ] Tests are included and passing
- [ ] Documentation is updated
- [ ] No breaking changes (or properly documented)
- [ ] Performance impact is considered
- [ ] Security implications are reviewed

## Release Process

We follow semantic versioning (SemVer):

- **MAJOR** version for incompatible API changes
- **MINOR** version for backwards-compatible functionality
- **PATCH** version for backwards-compatible bug fixes

### Release Schedule

- **Major releases**: Quarterly
- **Minor releases**: Monthly
- **Patch releases**: As needed

## Community Guidelines

### Code of Conduct

- Be respectful and inclusive
- Focus on constructive feedback
- Help others learn and grow
- Maintain professionalism

### Communication Channels

- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: General questions and discussions
- **Email**: security@signedge.com for security issues

## Getting Help

- Check the [documentation](./README.md)
- Search existing [issues](https://github.com/panasonic/signedge/issues)
- Ask in [discussions](https://github.com/panasonic/signedge/discussions)
- Contact maintainers

## Recognition

Contributors will be recognized in:

- Release notes
- Contributors section in README
- Annual contributor highlights

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to SignEdge! 🚀