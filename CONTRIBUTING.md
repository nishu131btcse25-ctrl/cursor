# Contributing to Panasonic SignEdge

Thank you for your interest in contributing to SignEdge! This document provides guidelines and information for contributors.

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm 9+
- Docker and Docker Compose
- PostgreSQL 15+
- Redis 7+
- Git

### Development Setup

1. **Fork and Clone**
   ```bash
   git clone https://github.com/your-username/panasonic-signedge.git
   cd panasonic-signedge
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp apps/backend/.env.example apps/backend/.env
   cp apps/cms/.env.local.example apps/cms/.env.local
   ```

4. **Start Development Services**
   ```bash
   docker-compose up -d postgres redis
   cd apps/backend && npm run migrate && npm run seed
   ```

5. **Start Development Servers**
   ```bash
   npm run dev
   ```

## 📋 Development Workflow

### Branch Naming

- `feature/description` - New features
- `bugfix/description` - Bug fixes
- `hotfix/description` - Critical fixes
- `docs/description` - Documentation updates
- `refactor/description` - Code refactoring

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
type(scope): description

feat(auth): add OAuth2 integration
fix(api): resolve user registration bug
docs(readme): update installation instructions
test(backend): add authentication tests
```

Types:
- `feat` - New features
- `fix` - Bug fixes
- `docs` - Documentation
- `style` - Code style changes
- `refactor` - Code refactoring
- `test` - Adding tests
- `chore` - Maintenance tasks

### Pull Request Process

1. **Create Feature Branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make Changes**
   - Write clean, documented code
   - Add tests for new functionality
   - Update documentation as needed

3. **Test Your Changes**
   ```bash
   npm run lint
   npm run type-check
   npm run test
   ```

4. **Commit and Push**
   ```bash
   git add .
   git commit -m "feat(scope): description"
   git push origin feature/your-feature-name
   ```

5. **Create Pull Request**
   - Use the PR template
   - Link related issues
   - Add screenshots for UI changes
   - Request appropriate reviewers

## 🧪 Testing Guidelines

### Backend Tests

```bash
cd apps/backend
npm run test              # Unit tests
npm run test:watch        # Watch mode
npm run test:coverage     # Coverage report
```

### Frontend Tests

```bash
cd apps/cms
npm run test              # Unit tests
npm run test:e2e          # End-to-end tests
```

### Test Requirements

- **Unit Tests**: All new functions and methods
- **Integration Tests**: API endpoints and services
- **E2E Tests**: Critical user workflows
- **Coverage**: Maintain >80% code coverage

## 📝 Code Style

### TypeScript Guidelines

- Use strict TypeScript configuration
- Prefer interfaces over types for object shapes
- Use proper typing, avoid `any`
- Document complex functions with JSDoc

### React Guidelines

- Use functional components with hooks
- Implement proper error boundaries
- Follow accessibility best practices
- Use semantic HTML elements

### API Guidelines

- Follow RESTful conventions
- Use proper HTTP status codes
- Implement comprehensive error handling
- Document all endpoints with OpenAPI

## 🏗️ Architecture Guidelines

### Backend Structure

```
apps/backend/src/
├── config/          # Configuration files
├── controllers/     # Request handlers
├── middleware/      # Express middleware
├── models/          # Database models
├── routes/          # API routes
├── services/        # Business logic
├── utils/           # Utility functions
└── types/           # Type definitions
```

### Frontend Structure

```
apps/cms/src/
├── app/             # Next.js app directory
├── components/      # React components
├── hooks/           # Custom hooks
├── lib/             # Utility libraries
├── store/           # State management
└── types/           # Type definitions
```

## 🔒 Security Guidelines

- Never commit secrets or credentials
- Use environment variables for configuration
- Implement proper input validation
- Follow OWASP security guidelines
- Use HTTPS in production

## 📚 Documentation

### Code Documentation

- Document all public APIs
- Include examples in JSDoc comments
- Keep README files up to date
- Document configuration options

### API Documentation

- Use OpenAPI/Swagger specifications
- Include request/response examples
- Document error responses
- Provide authentication details

## 🐛 Bug Reports

### Before Reporting

1. Check existing issues
2. Reproduce the bug
3. Test with latest version
4. Gather system information

### Bug Report Template

```markdown
**Describe the Bug**
A clear description of the bug.

**To Reproduce**
Steps to reproduce the behavior:
1. Go to '...'
2. Click on '...'
3. See error

**Expected Behavior**
What you expected to happen.

**Screenshots**
Add screenshots if applicable.

**Environment:**
- OS: [e.g., Ubuntu 20.04]
- Node.js: [e.g., 18.17.0]
- Browser: [e.g., Chrome 115]
- Version: [e.g., 1.0.0]

**Additional Context**
Any other context about the problem.
```

## 💡 Feature Requests

### Feature Request Template

```markdown
**Is your feature request related to a problem?**
A clear description of the problem.

**Describe the solution you'd like**
A clear description of what you want to happen.

**Describe alternatives you've considered**
Alternative solutions or features considered.

**Additional context**
Any other context or screenshots.
```

## 🎯 Performance Guidelines

- Optimize database queries
- Implement proper caching
- Use lazy loading for large datasets
- Monitor bundle sizes
- Implement proper error boundaries

## 🌐 Internationalization

- Use i18n libraries for text
- Support RTL languages
- Consider cultural differences
- Test with different locales

## ♿ Accessibility

- Follow WCAG 2.1 guidelines
- Use semantic HTML
- Implement keyboard navigation
- Provide alt text for images
- Test with screen readers

## 📦 Release Process

### Version Numbering

Follow [Semantic Versioning](https://semver.org/):
- `MAJOR.MINOR.PATCH`
- Major: Breaking changes
- Minor: New features
- Patch: Bug fixes

### Release Checklist

- [ ] Update version numbers
- [ ] Update CHANGELOG.md
- [ ] Run full test suite
- [ ] Update documentation
- [ ] Create release notes
- [ ] Tag release in Git

## 🤝 Code of Conduct

### Our Pledge

We pledge to make participation in our project a harassment-free experience for everyone, regardless of age, body size, disability, ethnicity, gender identity and expression, level of experience, nationality, personal appearance, race, religion, or sexual identity and orientation.

### Our Standards

**Positive behavior includes:**
- Using welcoming and inclusive language
- Being respectful of differing viewpoints
- Gracefully accepting constructive criticism
- Focusing on what is best for the community
- Showing empathy towards other community members

**Unacceptable behavior includes:**
- Harassment of any kind
- Discriminatory language or actions
- Personal attacks or insults
- Publishing private information without permission
- Other conduct inappropriate in a professional setting

### Enforcement

Report unacceptable behavior to [conduct@signedge.com](mailto:conduct@signedge.com). All reports will be reviewed and investigated promptly and fairly.

## 📞 Getting Help

- **Documentation**: Check the [docs](./docs/)
- **Issues**: Search existing [GitHub issues](https://github.com/panasonic/signedge/issues)
- **Discussions**: Join [GitHub Discussions](https://github.com/panasonic/signedge/discussions)
- **Discord**: Join our [Discord server](https://discord.gg/signedge)
- **Email**: Contact [support@signedge.com](mailto:support@signedge.com)

## 🏆 Recognition

Contributors will be recognized in:
- README contributors section
- Release notes
- Annual contributor awards
- Conference speaking opportunities

Thank you for contributing to SignEdge! 🚀